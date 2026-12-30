export type ChatDetailsData = {
  category: string
  title: string
  subtasks: readonly {
    name: string
    description: string
    status: 'done' | 'working'
  }[]
}

export type ChatModel = { family: string; id: string; name: string }
export type ChatMessage =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; content: string; modelName: string }

export type ChatSession = {
  id: string
  updatedAt: number
  draft: string
  model: ChatModel | null
  requestId: string | null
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
    tone: 'neutral' | 'active' | 'waiting' | 'done'
  }[]
}
