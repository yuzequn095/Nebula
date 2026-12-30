import type { IpcMain, IpcMainInvokeEvent, WebContents } from 'electron'
import { chatErrors, type ChatModel, type ChatReply, type ChatRequest, type ChatResult } from '../shared/chat'
import { runChatProcess } from './chatProcess'

const invalid = { ok: false, error: 'invalid' } as const
const bridgeError = { ok: false, error: 'bridge' } as const

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validModelId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 128 && /^[\w.-]+\/[\w.-]+$/.test(value)
}

function validRequest(value: unknown): value is ChatRequest {
  if (!record(value) || Object.keys(value).length !== 2 || !validModelId(value.modelId) ||
      !Array.isArray(value.messages) || value.messages.length % 2 !== 1) {
    return false
  }

  for (const [index, message] of value.messages.entries()) {
    if (!record(message) || Object.keys(message).length !== 2 ||
        message.role !== (index % 2 === 0 ? 'user' : 'assistant') ||
        typeof message.content !== 'string' || !message.content.trim()) return false
  }
  return true
}

// Return only the expected fields. Never forward raw child output or exceptions to the renderer.
function parseResult(op: 'models' | 'send', result: unknown): ChatResult<ChatModel[] | ChatReply> {
  if (!record(result)) return bridgeError
  if (result.ok === false) {
    const error = chatErrors.find(code => code === result.error)
    return error ? { ok: false, error } : bridgeError
  }
  if (result.ok !== true) return bridgeError
  const value = result.value
  if (op === 'models') {
    if (!Array.isArray(value)) return bridgeError
    const models: ChatModel[] = []
    const ids = new Set<string>()
    for (const entry of value) {
      if (!record(entry)) return bridgeError
      const { id, name, family } = entry
      if (!validModelId(id) || ids.has(id) || typeof name !== 'string' || !name.trim() ||
          typeof family !== 'string' || !family.trim()) return bridgeError
      ids.add(id)
      models.push({ id, name, family })
    }
    return { ok: true, value: models }
  }
  if (!record(value) || typeof value.content !== 'string') return bridgeError
  const { content, finish_reason } = value
  if (finish_reason != null && typeof finish_reason !== 'string') return bridgeError
  if (!content.trim()) return { ok: false, error: 'empty' }
  return { ok: true, value: { content, finish_reason } }
}

export function registerChatIpc(ipc: Pick<IpcMain, 'handle'>, script: string) {
  const windows = new Map<WebContents, { url: string; controller: AbortController }>()
  const running = new Map<'models' | 'send', AbortSignal>()

  async function invoke(event: IpcMainInvokeEvent, op: 'models' | 'send', args: unknown[]) {
    const owner = windows.get(event.sender)
    if (!owner || !event.senderFrame || event.senderFrame !== event.sender.mainFrame ||
        event.senderFrame.url !== owner.url || event.sender.getURL() !== owner.url) return invalid

    const [payload] = args
    let request
    if (op === 'send') {
      if (args.length !== 1 || !validRequest(payload)) return invalid
      request = { op, modelId: payload.modelId, messages: payload.messages }
    } else {
      if (args.length !== 0) return invalid
      request = { op }
    }

    if (running.has(op)) return { ok: false, error: 'busy' }
    const { signal } = owner.controller
    running.set(op, signal)
    try {
      return parseResult(op, await runChatProcess(script, request, signal))
    } catch {
      return bridgeError
    } finally {
      if (running.get(op) === signal) running.delete(op)
    }
  }

  ipc.handle('chat:models', (event, ...args) => invoke(event, 'models', args))
  ipc.handle('chat:send', (event, ...args) => invoke(event, 'send', args))

  return function trustWindow(contents: WebContents, url: string) {
    const owner = { url, controller: new AbortController() }
    windows.set(contents, owner)

    function cancelDocument() {
      const { controller } = owner
      for (const [op, signal] of running) {
        if (signal === controller.signal) running.delete(op)
      }
      controller.abort()
    }

    function replaceDocument() {
      cancelDocument()
      owner.controller = new AbortController()
    }

    // Only committed main-frame document navigations emit did-navigate.
    contents.on('did-navigate', replaceDocument)
    contents.on('render-process-gone', replaceDocument)
    contents.once('destroyed', () => {
      windows.delete(contents)
      cancelDocument()
    })
  }
}
