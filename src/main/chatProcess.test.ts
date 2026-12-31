import { EventEmitter } from 'node:events'
import { resolve } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { runChatProcess } from './chatProcess'
import { findDaedalus, findPython } from './chatRuntime'

const spawn = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', () => ({ spawn }))
vi.mock('./chatRuntime', () => ({ findDaedalus: vi.fn(), findPython: vi.fn() }))

const python = resolve('Python 目录/python.exe')
const root = resolve('模型目录/Daedalus repo')
const script = resolve('scripts/daedalus_chat.py')
const request = { op: 'send', messages: [{ role: 'user', content: '一行\n & %PATH% "two"' }] }

beforeEach(() => {
  vi.stubEnv('NEBULA_PYTHON', python)
  vi.stubEnv('NEBULA_DAEDALUS_ROOT', root)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
  spawn.mockReset()
  vi.mocked(findDaedalus).mockReset()
  vi.mocked(findPython).mockReset()
})

function start() {
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
    pid: 123, exitCode: null as number | null, signalCode: null, kill: vi.fn()
  })
  spawn.mockReturnValueOnce(child)
  const controller = new AbortController()
  const result = runChatProcess(script, request, controller.signal)
  return { child, controller, result }
}

it('uses a fixed script and UTF-8 stdin, waits for close and reassembles split characters', async () => {
  vi.stubEnv('PRIVATE_TOKEN', 'secret')
  const { child, result, controller } = start()
  expect(spawn).toHaveBeenCalledExactlyOnceWith(python, ['-B', '-X', 'utf8', script], expect.objectContaining({
    shell: false, windowsHide: true, env: expect.objectContaining({ NEBULA_DAEDALUS_ROOT: root })
  }))
  expect(spawn.mock.calls[0][2].env).not.toHaveProperty('PRIVATE_TOKEN')
  expect(child.stdin.writableEnded).toBe(true)
  expect(child.stdin.read().toString('utf8')).toBe(JSON.stringify(request))
  child.stderr.write('private warning')
  const reply = { ok: true, value: { content: '中文' } }
  const bytes = Buffer.from(JSON.stringify(reply))
  child.exitCode = 0
  child.emit('exit', 0)
  child.stdout.write(bytes.subarray(0, -5))
  child.stdout.write(bytes.subarray(-5))
  child.emit('close', 0)
  await expect(result).resolves.toEqual(reply)
  controller.abort()
  expect(child.kill).not.toHaveBeenCalled()
})

it('uses discovered paths for a desktop launch without exporting them to the parent', async () => {
  vi.stubEnv('NEBULA_PYTHON', undefined)
  vi.stubEnv('NEBULA_DAEDALUS_ROOT', undefined)
  vi.mocked(findDaedalus).mockReturnValue(root)
  vi.mocked(findPython).mockResolvedValue(python)
  const { child, result } = start()
  await vi.waitFor(() => expect(spawn).toHaveBeenCalledOnce())
  expect(findDaedalus).toHaveBeenCalledWith(script)
  expect(spawn).toHaveBeenCalledWith(python, ['-B', '-X', 'utf8', script], expect.objectContaining({
    env: expect.objectContaining({ NEBULA_DAEDALUS_ROOT: root })
  }))
  expect(process.env.NEBULA_PYTHON).toBeUndefined()
  expect(process.env.NEBULA_DAEDALUS_ROOT).toBeUndefined()
  child.stdout.write('{"ok":true}')
  child.emit('close', 0)
  await expect(result).resolves.toEqual({ ok: true })
})

it('respects individual overrides and avoids starting the bridge after a reload during discovery', async () => {
  vi.stubEnv('NEBULA_PYTHON', undefined)
  vi.mocked(findPython).mockResolvedValue(python)
  const controller = new AbortController()
  const pending = runChatProcess(script, request, controller.signal)
  controller.abort()
  await expect(pending).resolves.toEqual({ ok: false, error: 'bridge' })
  expect(findPython).toHaveBeenCalledOnce()
  expect(findDaedalus).not.toHaveBeenCalled()
  expect(spawn).not.toHaveBeenCalled()
})

it('does not silently replace explicit paths or launch when discovery fails', async () => {
  const run = () => runChatProcess(script, request, new AbortController().signal)
  vi.stubEnv('NEBULA_DAEDALUS_ROOT', 'relative')
  await expect(run()).resolves.toMatchObject({ error: 'configuration' })
  expect(findDaedalus).not.toHaveBeenCalled()
  vi.stubEnv('NEBULA_DAEDALUS_ROOT', undefined)
  await expect(run()).resolves.toMatchObject({ error: 'configuration' })
  expect(findDaedalus).toHaveBeenCalledOnce()
  expect(findPython).not.toHaveBeenCalled()
  expect(spawn).not.toHaveBeenCalled()
})

it('rejects missing or relative paths, prior cancellation and oversized input without spawning', async () => {
  const controller = new AbortController()
  const run = (input: unknown) => runChatProcess(script, input, controller.signal)
  await expect(run('x'.repeat(4 * 1024 * 1024))).resolves.toMatchObject({ error: 'context' })
  controller.abort()
  await expect(run(request)).resolves.toMatchObject({ ok: false })
  for (const path of ['', 'relative']) {
    vi.stubEnv('NEBULA_PYTHON', path)
    await expect(run(request)).resolves.toMatchObject({ error: 'configuration' })
  }
  expect(spawn).not.toHaveBeenCalled()
})

it.each([
  [1, Buffer.from('{"ok":true}')],
  [0, Buffer.from('not JSON')],
  [0, Buffer.from('{} {}')],
  [0, Buffer.from([34, 255, 34])]
] as const)('sanitizes a nonzero exit or invalid output, case %#', async (code, output) => {
  const { child, result } = start()
  child.stderr.write('private path')
  child.stdout.write(output)
  child.exitCode = code
  child.emit('close', code)
  await expect(result).resolves.toEqual({ ok: false, error: 'bridge' })
})

it.each(['timeout', 'abort', 'stdout', 'stderr', 'stdin'])('reaps only its child on %s', async (reason) => {
  vi.useFakeTimers()
  const { child, result, controller } = start()
  if (reason === 'timeout') {
    vi.advanceTimersByTime(180_000)
    expect(child.kill).not.toHaveBeenCalled()
    vi.advanceTimersByTime(30_000)
  } else if (reason === 'abort') controller.abort()
  else if (reason === 'stdin') child.stdin.emit('error', new Error('EPIPE'))
  else if (reason === 'stdout') child.stdout.write(Buffer.alloc(4 * 1024 * 1024 + 1))
  else child.stderr.write(Buffer.alloc(64 * 1024 + 1))
  await expect(result).resolves.toEqual({ ok: false, error: reason === 'timeout' ? 'timeout' : 'bridge' })
  controller.abort()
  expect(child.kill).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('contains both synchronous and asynchronous launch failures', async () => {
  const error = new Error('private path')
  spawn.mockImplementationOnce(() => { throw error })
  const expected = { ok: false, error: 'configuration' }
  await expect(runChatProcess(script, request, new AbortController().signal)).resolves.toEqual(expected)
  const { child, result } = start()
  child.emit('error', error)
  await expect(result).resolves.toEqual(expected)
})
