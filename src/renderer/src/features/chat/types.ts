import type { ChatError, ChatOption } from '../../../../shared/chat'

export type ChatDetailsData = {
  category: string
  title: string
  subtasks: readonly {
    name: string
    description: string
    status: 'done' | 'working'
  }[]
}

export type ChatMessage =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; content: string; modelName: string; truncated?: boolean }

export type ChatSelection = {
  model: ChatOption
  // Omitted for a binding without levels. Only an explicit Default sets null.
  effort?: string | null
}

export type ChatSession = {
  id: string
  updatedAt: number
  draft: string
  selection: ChatSelection | null
  requestId: string | null
  error?: ChatError
  messages: readonly ChatMessage[]
  details?: ChatDetailsData
}

export type ChatGroup = {
  label: string
  sessions: {
    id: string
    title: string
    preview: string
    time: string
  }[]
}
