import { join, resolve } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { findDaedalus } from './chatRuntime'

const { exists, probe } = vi.hoisted(() => ({ exists: vi.fn(), probe: vi.fn() }))
vi.mock('node:fs', () => ({ existsSync: exists }))
vi.mock('node:child_process', () => ({ execFile: probe }))

const project = resolve('work space', 'Nebula')
const root = resolve(project, '..', 'Daedalus')
const launcher = resolve('Windows', 'py.exe')
const python = resolve('Python 目录', 'python.exe')
const env = { SYSTEMROOT: resolve('Windows') }

afterEach(() => {
  vi.resetModules()
  exists.mockReset()
  probe.mockReset()
})

it('locates the sibling checkout from both bridge locations independently of the working directory', () => {
  exists.mockImplementation(path => [
    join(project, 'package.json'), join(root, 'daedalus', 'gateway', '__init__.py')
  ].includes(path))
  expect(findDaedalus(join(project, 'scripts', 'daedalus_chat.py'))).toBe(root)
  expect(findDaedalus(join(project, 'release', 'win-unpacked', 'resources', 'daedalus_chat.py'))).toBe(root)
})

it('does not search arbitrary ancestors or use incomplete checkouts', () => {
  exists.mockReturnValue(true)
  expect(findDaedalus(join(project, 'Downloads', 'resources', 'daedalus_chat.py'))).toBeUndefined()
  expect(findDaedalus(join(project, 'old-release', 'win-unpacked', 'resources', 'daedalus_chat.py'))).toBeUndefined()
  expect(findDaedalus('scripts/daedalus_chat.py')).toBeUndefined()
  exists.mockImplementation(path => path === join(project, 'package.json'))
  expect(findDaedalus(join(project, 'scripts', 'daedalus_chat.py'))).toBeUndefined()
})

it('stops discovery when the document is cancelled and ignores failed launchers', async () => {
  const { findPython } = await import('./chatRuntime')
  const controller = new AbortController()
  probe.mockImplementation((_file, _args, _options, callback) => {
    controller.abort()
    callback(new Error('unavailable'), python)
  })
  expect(await findPython(env, controller.signal, 'win32')).toBeUndefined()
  expect(probe).toHaveBeenCalledOnce()
})

it('uses only a fixed launcher to find the actual interpreter and ignores malformed results', async () => {
  const { findPython } = await import('./chatRuntime')
  const signal = new AbortController().signal
  expect(await findPython({}, signal, 'win32')).toBeUndefined()
  expect(await findPython(env, signal, 'linux')).toBeUndefined()
  expect(probe).not.toHaveBeenCalled()
  probe.mockImplementation((_file, _args, _options, callback) => callback(null, 'relative.exe\n'))
  expect(await findPython(env, signal, 'win32')).toBeUndefined()
  probe.mockImplementation((_file, _args, _options, callback) => callback(null, python + '\r\n'))
  expect(await findPython(env, signal, 'win32')).toBe(python)
  expect(probe).toHaveBeenLastCalledWith(launcher, expect.arrayContaining(['-3.10', '-I', '-S']),
    expect.objectContaining({ shell: false, windowsHide: true, signal, timeout: 5000 }), expect.any(Function))
  probe.mockClear()
  expect(await findPython(env, signal, 'win32')).toBe(python)
  expect(probe).not.toHaveBeenCalled()
})
