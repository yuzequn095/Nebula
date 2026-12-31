import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { isAbsolute } from 'node:path'
import { TextDecoder } from 'node:util'
import { findDaedalus, findPython } from './chatRuntime'

const maxBytes = 4 * 1024 * 1024
const timeoutMs = 210_000 // Gateway allows 180 seconds for the read alone.
const failed = { ok: false, error: 'bridge' }
const unconfigured = { ok: false, error: 'configuration' }

export async function runChatProcess(script: string, request: unknown, signal: AbortSignal): Promise<unknown> {
  const root = process.env.NEBULA_DAEDALUS_ROOT ?? findDaedalus(script)
  const override = process.env.NEBULA_PYTHON
  if (!root || !isAbsolute(root) || (override !== undefined && !isAbsolute(override))) return unconfigured
  if (signal.aborted) return failed

  let input: string
  try {
    input = JSON.stringify(request)
    if (Buffer.byteLength(input) > maxBytes) return { ok: false, error: 'context' }
  } catch {
    return failed
  }

  let child: ChildProcessWithoutNullStreams
  try {
    // Keep user-site packages available without inheriting tokens or Python path overrides.
    const { SYSTEMROOT, USERPROFILE, LOCALAPPDATA, APPDATA, HOME, TEMP, TMP } = process.env
    const env = { SYSTEMROOT, USERPROFILE, LOCALAPPDATA, APPDATA, HOME, TEMP, TMP }
    const python = override ?? await findPython(env, signal)
    if (signal.aborted) return failed
    if (!python) return unconfigured
    child = spawn(python, ['-B', '-X', 'utf8', script], {
      shell: false,
      windowsHide: true,
      env: { ...env, NEBULA_DAEDALUS_ROOT: root }
    })
  } catch {
    return unconfigured
  }

  return new Promise<unknown>((resolve) => {
    const chunks: Buffer[] = []
    let stdoutBytes = 0
    let stderrBytes = 0
    let settled = false
    const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), timeoutMs)

    function finish(result: unknown) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      if (child.pid && child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      resolve(result)
    }

    const abort = () => finish(failed)
    signal.addEventListener('abort', abort, { once: true })
    child.on('error', () => finish(unconfigured))
    child.stdin.on('error', abort)
    child.stdout.on('error', abort)
    child.stderr.on('error', abort)
    child.stderr.on('data', (chunk: Buffer) => {
      stderrBytes += chunk.length
      if (stderrBytes > 64 * 1024) abort()
    })
    child.stdout.on('data', (chunk: Buffer) => {
      stdoutBytes += chunk.length
      if (stdoutBytes > maxBytes) return abort()
      chunks.push(chunk)
    })
    child.once('close', (code) => {
      if (settled || code !== 0) return abort()
      try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
        finish(JSON.parse(text))
      } catch {
        abort()
      }
    })
    try {
      child.stdin.end(input, 'utf8')
    } catch {
      abort()
    }
  })
}
