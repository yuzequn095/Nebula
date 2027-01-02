import type { IpcMain, IpcMainInvokeEvent, WebContents } from 'electron'
import { chatErrors, type ChatOption, type ChatReply, type ChatRequest, type ChatResult } from '../shared/chat'
import { runChatProcess } from './chatProcess'

const invalid = { ok: false, error: 'invalid' } as const
const bridgeError = { ok: false, error: 'bridge' } as const

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validOptionField(value: unknown): value is string {
  // Match Python's character limit, including code points spanning two UTF-16 units.
  const limit = 256
  return typeof value === 'string' && value.length <= limit * 2 && value.trim().length > 0 &&
    (value.length <= limit || Array.from(value).length <= limit)
}

function validEffort(value: unknown): value is string {
  return validOptionField(value) && value.trim() === value && value.toLowerCase() !== 'default'
}

function validRequest(value: unknown): value is ChatRequest {
  if (!record(value) || !validOptionField(value.bindingId) ||
      !Array.isArray(value.messages) || value.messages.length % 2 !== 1) {
    return false
  }
  const hasEffort = Object.hasOwn(value, 'effort')
  if (Object.keys(value).length !== (hasEffort ? 3 : 2) ||
      (hasEffort && !validEffort(value.effort))) return false

  for (const [index, message] of value.messages.entries()) {
    if (!record(message) || Object.keys(message).length !== 2 ||
        message.role !== (index % 2 === 0 ? 'user' : 'assistant') ||
        typeof message.content !== 'string' || !message.content.trim()) return false
  }
  return true
}

// Return only the expected fields. Never forward raw child output or exceptions to the renderer.
function parseResult(op: 'models' | 'send', result: unknown): ChatResult<ChatOption[] | ChatReply> {
  if (!record(result)) return bridgeError
  if (result.ok === false) {
    const error = chatErrors.find(code => code === result.error)
    return error ? { ok: false, error } : bridgeError
  }
  if (result.ok !== true) return bridgeError
  const value = result.value
  if (op === 'models') {
    if (!Array.isArray(value)) return bridgeError
    const options: ChatOption[] = []
    const bindings = new Set<string>()
    for (const entry of value) {
      if (!record(entry)) return bridgeError
      const { bindingId, familyId, familyName, modelId, modelName, serviceId, serviceName } = entry
      if (!validOptionField(bindingId) || bindings.has(bindingId) ||
          !validOptionField(familyId) || !validOptionField(familyName) ||
          !validOptionField(modelId) || !validOptionField(modelName) ||
          !validOptionField(serviceId) || !validOptionField(serviceName) ||
          !Array.isArray(entry.supportedEfforts)) return bridgeError
      const efforts = new Set<string>()
      for (const effort of entry.supportedEfforts) {
        if (!validEffort(effort) || efforts.has(effort)) return bridgeError
        efforts.add(effort)
      }
      bindings.add(bindingId)
      options.push({
        bindingId, familyId, familyName, modelId, modelName, serviceId, serviceName,
        supportedEfforts: [...efforts]
      })
    }
    return { ok: true, value: options }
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
      const { bindingId, messages, effort } = payload
      request = { op, bindingId, messages, ...(effort === undefined ? {} : { effort }) }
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
