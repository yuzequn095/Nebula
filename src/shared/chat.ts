export type ChatOption = {
  bindingId: string
  familyId: string
  familyName: string
  modelId: string
  modelName: string
  serviceId: string
  serviceName: string
  supportedEfforts: string[]
}

export type ChatRequest = {
  bindingId: string
  messages: { role: 'user' | 'assistant'; content: string }[]
  effort?: string
}
export type ChatReply = { content: string; finish_reason?: string | null }

export const chatErrors = [
  'configuration', 'binding', 'unavailable', 'timeout', 'context', 'empty', 'invalid', 'busy', 'bridge'
] as const
export type ChatError = typeof chatErrors[number]
export type ChatResult<T> = { ok: true; value: T } | { ok: false; error: ChatError }

export interface ChatClient {
  listModels(): Promise<ChatResult<ChatOption[]>>
  send(request: ChatRequest): Promise<ChatResult<ChatReply>>
}
