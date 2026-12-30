export type ChatModel = { id: string; family: string; name: string }
export type ChatRequest = {
  modelId: string
  messages: { role: 'user' | 'assistant'; content: string }[]
}
export type ChatReply = { content: string; finish_reason?: string | null }

export const chatErrors = [
  'configuration', 'binding', 'unavailable', 'timeout', 'context', 'empty', 'invalid', 'busy', 'bridge'
] as const
export type ChatError = typeof chatErrors[number]
export type ChatResult<T> = { ok: true; value: T } | { ok: false; error: ChatError }

export interface ChatClient {
  listModels(): Promise<ChatResult<ChatModel[]>>
  send(request: ChatRequest): Promise<ChatResult<ChatReply>>
}
