import { useReducer, useRef } from 'react'
import type { ChatModel } from '../../../../shared/chat'
import { chatReducer, groupSessions, initialState } from './sessions'
import type { ChatSession } from './types'

export function useChatSessions(sessions: readonly ChatSession[]) {
  const [state, dispatch] = useReducer(chatReducer, sessions, initialState)
  const input = useRef<HTMLTextAreaElement>(null)
  const selected = state.sessions.find(session => session.id === state.selectedId)
  const changeDraft = (value: string) => dispatch({ type: 'draft', value })

  return {
    selected,
    selectedId: state.selectedId,
    groups: groupSessions(state.sessions, Date.now()),
    detailsOpen: state.detailsOpen,
    setDetails: (open: boolean) => dispatch({ type: 'details', open }),
    select: (id: string) => dispatch({ type: 'select', id }),
    create() {
      dispatch({ type: 'create', id: crypto.randomUUID(), now: Date.now() })
      input.current?.focus()
    },
    input,
    draft: selected?.draft ?? state.welcomeDraft,
    changeDraft,
    chooseModel(model: ChatModel) {
      dispatch({ type: 'model', model })
      input.current?.focus()
    },
    choosePrompt(prompt: string) {
      changeDraft(prompt)
      input.current?.focus()
    }
  }
}
