import { useReducer, useRef, useState } from 'react'
import type { ChatClient, ChatOption, ChatReply, ChatResult } from '../../../../shared/chat'
import { chatReducer, groupSessions, initialState, prepareTurn } from './sessions'
import type { ChatSelection, ChatSession } from './types'

export function useChatSessions(sessions: readonly ChatSession[], client: ChatClient) {
  const [state, dispatch] = useReducer(chatReducer, sessions, initialState)
  const input = useRef<HTMLTextAreaElement>(null)
  const inFlight = useRef(false)
  const [picking, setPicking] = useState(false)
  const busy = picking || state.sessions.some(session => session.requestId !== null)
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
    setPicking,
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
      if (selected?.selection) dispatch({ type: 'refresh', sessionId: selected.id, options })
    },
    chooseModel(selection: ChatSelection) {
      dispatch({ type: 'model', selection })
      input.current?.focus()
    },
    choosePrompt(prompt: string) {
      changeDraft(prompt)
      input.current?.focus()
    }
  }
}
