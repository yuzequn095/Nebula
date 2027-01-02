import type { ChatOption, ChatReply, ChatRequest, ChatResult } from '../../../../shared/chat'
import type { ChatGroup, ChatMessage, ChatSelection, ChatSession } from './types'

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
  | { type: 'model'; selection: ChatSelection }
  | { type: 'refresh'; sessionId: string; options: ChatOption[] }
  | { type: 'submit'; session: ChatSession }
  | { type: 'finish'; sessionId: string; requestId: string; modelName: string; result: ChatResult<ChatReply> }

export function initialState(sessions: readonly ChatSession[] = []): ChatState {
  return { sessions, selectedId: null, welcomeDraft: '', detailsOpen: false }
}

export function refreshSelection(selection: ChatSelection, options: ChatOption[]): ChatSelection | null {
  const model = options.find(option => option.bindingId === selection.model.bindingId)
  if (!model) return null
  const { effort } = selection
  if (typeof effort === 'string' && !model.supportedEfforts.includes(effort)) return null
  if (effort === undefined && model.supportedEfforts.length) return null
  return { ...selection, model }
}

export function prepareTurn(session: ChatSession, requestId: string, now: number) {
  if (!session.selection || !session.draft.trim() || session.requestId) return
  const { model, effort } = session.selection

  // A failed turn still owns its user row after a binding is reselected.
  const last = session.messages.at(-1)
  const previous = last?.role === 'user' ? last : undefined
  const history = previous ? session.messages.slice(0, -1) : session.messages
  const user: ChatMessage = {
    id: previous?.id ?? `${requestId}-user`, role: 'user', content: session.draft
  }
  const messages = [...history, user]
  const request: ChatRequest = {
    bindingId: model.bindingId,
    ...(typeof effort === 'string' ? { effort } : {}),
    messages: messages.map(({ role, content }) => ({ role, content }))
  }
  return {
    request,
    modelName: model.modelName,
    session: { ...session, messages, updatedAt: now, draft: '', requestId, error: undefined }
  }
}

export function chatReducer(state: ChatState, action: Action): ChatState {
  switch (action.type) {
    case 'create': {
      const session: ChatSession = {
        id: action.id,
        updatedAt: action.now,
        draft: state.welcomeDraft,
        messages: [],
        selection: null,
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
      return updateSession(state, state.selectedId, session => ({
        ...session, selection: action.selection, error: session.error === 'binding' ? undefined : session.error
      }))
    case 'refresh':
      return updateSession(state, action.sessionId, session => {
        if (!session.selection || session.requestId) return session
        const selection = refreshSelection(session.selection, action.options)
        return selection ? { ...session, selection } : { ...session, selection: null, error: 'binding' }
      })
    case 'submit':
      return { ...state, sessions: [action.session, ...state.sessions.filter(s => s.id !== action.session.id)] }
    case 'finish':
      return updateSession(state, action.sessionId, session => {
        if (session.requestId !== action.requestId) return session
        const { result } = action
        if (!result.ok || !result.value.content.trim()) {
          return {
            ...session,
            requestId: null,
            selection: !result.ok && result.error === 'binding' ? null : session.selection,
            draft: session.messages.at(-1)!.content,
            error: result.ok ? 'empty' : result.error
          }
        }
        const reply: ChatMessage = {
          role: 'assistant',
          id: `${action.requestId}-assistant`,
          content: result.value.content,
          modelName: action.modelName,
          truncated: result.value.finish_reason === 'length'
        }
        return { ...session, requestId: null, messages: [...session.messages, reply] }
      })
  }
}

function updateSession(state: ChatState, id: string, update: (session: ChatSession) => ChatSession) {
  return { ...state, sessions: state.sessions.map(session => session.id === id ? update(session) : session) }
}

function snippet(text: string, max: number) {
  const characters = Array.from(text.trim().replace(/\s+/g, ' ').slice(0, max * 2 + 1))
  return characters.length > max ? characters.slice(0, max).join('') + '…' : characters.join('')
}

function sessionTitle(session: ChatSession) {
  const first = session.messages[0]?.content.trim() ?? ''
  const end = first.search(/[?？。！!\n]|\.(?=\s)/)
  return snippet(end < 0 ? first : first.slice(0, end + 1), 36) || 'New chat'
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
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    })
  }
  return [...groups.values()]
}
