import type { ChatModel } from '../../../../shared/chat'
import type { ChatGroup, ChatSession } from './types'

export type ChatState = {
  sessions: readonly ChatSession[]
  selectedId: string | null
  welcomeDraft: string
  detailsOpen: boolean
}

type Action =
  | { type: 'create'; id: string; now: number }
  | { type: 'select'; id: string }
  | { type: 'details'; open: boolean }
  | { type: 'draft'; value: string }
  | { type: 'model'; model: ChatModel }

export function initialState(sessions: readonly ChatSession[] = []): ChatState {
  return { sessions, selectedId: null, welcomeDraft: '', detailsOpen: false }
}

export function chatReducer(state: ChatState, action: Action): ChatState {
  switch (action.type) {
    case 'create': {
      const session: ChatSession = {
        id: action.id,
        updatedAt: action.now,
        draft: state.welcomeDraft,
        messages: [],
        model: null,
        requestId: null
      }
      return { ...initialState([session, ...state.sessions]), selectedId: session.id }
    }
    case 'select':
      return { ...state, selectedId: action.id, detailsOpen: false }
    case 'details':
      return { ...state, detailsOpen: action.open }
    case 'draft':
      if (!state.selectedId) return { ...state, welcomeDraft: action.value }
      return updateSession(state, state.selectedId, session => ({ ...session, draft: action.value }))
    case 'model':
      if (!state.selectedId) return state
      return updateSession(state, state.selectedId, session => ({ ...session, model: action.model }))
  }
}

function updateSession(state: ChatState, id: string, update: (session: ChatSession) => ChatSession) {
  return { ...state, sessions: state.sessions.map(session => session.id === id ? update(session) : session) }
}

function snippet(text: string, max: number) {
  const characters = Array.from(text.trim().replace(/\s+/g, ' '))
  return characters.length > max ? characters.slice(0, max).join('') + '…' : characters.join('')
}

export function sessionTitle(session: ChatSession) {
  return snippet(session.messages[0]?.content ?? '', 36) || 'New chat'
}

export function groupSessions(sessions: readonly ChatSession[], now: number): ChatGroup[] {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const groups = new Map<string, ChatGroup>()
  for (const session of sessions) {
    const date = new Date(session.updatedAt)
    const label = date >= today ? 'Today' : date >= yesterday ? 'Yesterday' : 'Earlier'
    let group = groups.get(label)
    if (!group) {
      group = { label, sessions: [] }
      groups.set(label, group)
    }
    const last = session.messages.at(-1)
    group.sessions.push({
      id: session.id,
      title: sessionTitle(session),
      preview: snippet(last?.content ?? session.draft, 80),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      tone: session.requestId ? 'active' : last?.role === 'assistant' ? 'done' : 'neutral'
    })
  }
  return [...groups.values()]
}
