export type ChatDetailsData = {
  category: string
  title: string
  subtasks: readonly {
    name: string
    description: string
    status: 'done' | 'working'
  }[]
}

export type ChatSession = {
  id: string
  title: string
  preview: string
  time: string
  tone: 'neutral' | 'active' | 'waiting' | 'done'
  details?: ChatDetailsData
  messages: readonly { author: 'You' | 'Noema'; body: string }[]
}

export type ChatGroup = { label: string; sessions: readonly ChatSession[] }
