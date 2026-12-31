import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'

// Only trust the sibling of a known Nebula checkout, never the launch directory.
export function findDaedalus(script: string): string | undefined {
  if (!isAbsolute(script)) return
  const dir = dirname(script)
  const packedProject = resolve(dir, '../../..')
  let project: string
  if (basename(dir) === 'scripts') {
    project = dirname(dir)
  } else if (dir === join(packedProject, 'release', 'win-unpacked', 'resources')) {
    project = packedProject
  } else {
    return
  }
  const root = join(dirname(project), 'Daedalus')
  if (existsSync(join(project, 'package.json')) &&
      existsSync(join(root, 'daedalus', 'gateway', '__init__.py'))) return root
}

// The launcher only reports a path. Start the bridge with the interpreter itself
// so that cancelling a request terminates the process doing the work.
function probe(launcher: string, version: string, env: NodeJS.ProcessEnv, signal: AbortSignal) {
  const code = 'import sys; print(sys.executable if sys.version_info >= (3, 10) else "")'
  return new Promise<string | undefined>(resolvePath => {
    execFile(launcher, [version, '-I', '-S', '-B', '-X', 'utf8', '-c', code], {
      env, signal, timeout: 5000, maxBuffer: 8192, windowsHide: true, shell: false, encoding: 'utf8'
    }, (error, output) => {
      const path = error ? '' : output.trim()
      resolvePath(isAbsolute(path) && !/[\r\n\0]/.test(path) ? path : undefined)
    })
  })
}

let detectedPython: string | undefined

export async function findPython(env: NodeJS.ProcessEnv, signal: AbortSignal, platform = process.platform) {
  if (platform !== 'win32') return
  if (detectedPython) return detectedPython
  const launchers = [
    env.SYSTEMROOT && isAbsolute(env.SYSTEMROOT) && join(env.SYSTEMROOT, 'py.exe'),
    env.LOCALAPPDATA && isAbsolute(env.LOCALAPPDATA) &&
      join(env.LOCALAPPDATA, 'Programs', 'Python', 'Launcher', 'py.exe')
  ]
  for (const launcher of launchers) {
    if (!launcher) continue
    for (const version of ['-3.10', '-3']) {
      if (signal.aborted) return
      const python = await probe(launcher, version, env, signal)
      if (python) {
        detectedPython = python
        return python
      }
    }
  }
}
