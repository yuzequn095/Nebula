import { useReducer, useRef } from 'react'
import type { ChatClient, ChatOption, ChatReply, ChatResult } from '../../../../shared/chat'
import { chatReducer, groupSessions, initialState, prepareTurn } from './sessions'
import type { ChatSession } from './types'

export function useChatSessions(sessions: readonly ChatSession[], client: ChatClient) {
  const [state, dispatch] = useReducer(chatReducer, sessions, initialState)
  const input = useRef<HTMLTextAreaElement>(null)
  const inFlight = useRef(false)
  const busy = state.sessions.some(session => session.requestId !== null)
  const selected = state.sessions.find(session => session.id === state.selectedId)
  const changeDraft = (value: string) => dispatch({ type: 'draft', value })

  async function send() {
    if (busy || inFlight.current || !selected) return
    const requestId = crypto.randomUUID()
    const turn = prepareTurn(selected, requestId, Date.now())
    if (!turn) return

    inFlight.current = true
    dispatch({ type: 'submit', session: turn.session })
    input.current?.focus()
    let result: ChatResult<ChatReply>
    try {
      result = await client.send(turn.request)
    } catch {
      result = { ok: false, error: 'bridge' }
    } finally {
      inFlight.current = false
    }
    dispatch({ type: 'finish', requestId, sessionId: selected.id, modelName: turn.modelName, result })
  }

  return {
    send,
    busy,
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
    refreshModels(options: ChatOption[]) {
      if (selected?.model) dispatch({ type: 'refresh', sessionId: selected.id, options })
    },
    chooseModel(model: ChatOption) {
      dispatch({ type: 'model', model })
      input.current?.focus()
    },
    choosePrompt(prompt: string) {
      changeDraft(prompt)
      input.current?.focus()
    }
  }
}
