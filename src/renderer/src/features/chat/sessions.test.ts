import { expect, it } from 'vitest'
import { glm, model } from './chatOptions.fixture'
import { chatReducer, groupSessions, initialState, prepareTurn, refreshSelection } from './sessions'

const selection = { model }

it('distinguishes a confirmed Default from a binding that has never offered a choice', () => {
  const legacy = { ...glm, supportedEfforts: [] }
  const confirmed = { model: glm, effort: null }
  const empty = refreshSelection(confirmed, [legacy])!
  expect(refreshSelection(empty, [glm])).toEqual(confirmed)
  expect(refreshSelection({ model: legacy }, [glm])).toBeNull()
  expect(refreshSelection({ model: glm, effort: 'high' }, [legacy])).toBeNull()
})

it('keeps the sent binding and native effort fixed while awaiting a reply', () => {
  const state = chatReducer(initialState(), { type: 'create', id: 'a', now: 1 })
  const choice = { model: glm, effort: 'high' }
  const turn = prepareTurn({ ...state.sessions[0], selection: choice, draft: 'Hi' }, 'first', 2)!
  const pending = chatReducer(state, { type: 'submit', session: turn.session })
  const refreshed = chatReducer(pending, { type: 'refresh', sessionId: 'a', options: [] })
  expect(refreshed.sessions[0].selection).toEqual(choice)
  expect(turn.request).toStrictEqual({
    bindingId: glm.bindingId, effort: 'high', messages: [{ role: 'user', content: 'Hi' }]
  })
})

it('keeps a welcome draft only for the first chat and isolates later choices', () => {
  const welcome = chatReducer(initialState(), { type: 'draft', value: 'draft' })
  const first = chatReducer(welcome, { type: 'create', id: 'a', now: 1 })
  const selected = chatReducer(first, { type: 'model', selection })
  const next = chatReducer(selected, { type: 'create', id: 'b', now: 1 })
  expect(next.selectedId).toBe('b')
  expect(next.sessions).toMatchObject([
    { id: 'b', draft: '', selection: null, requestId: null, messages: [] },
    { id: 'a', draft: 'draft', selection }
  ])
  expect(chatReducer(next, { type: 'select', id: 'a' }).selectedId).toBe('a')
  expect(first.sessions[0].selection).toBeNull()
})

it('keeps completed history on failure and ignores stale or duplicate replies', () => {
  const state = chatReducer(initialState(), { type: 'create', id: 'a', now: 1 })
  const session = { ...state.sessions[0], draft: 'Question', selection }
  const first = prepareTurn(session, 'first', 1)!
  const pending = chatReducer(state, { type: 'submit', session: first.session })
  expect(prepareTurn(first.session, 'duplicate', 2)).toBeUndefined()

  const reply = {
    type: 'finish', sessionId: 'a', requestId: 'first', modelName: model.modelName,
    result: { ok: true, value: { content: 'Partial', finish_reason: 'length' } }
  } as const
  const completed = chatReducer(pending, reply)
  expect(completed.sessions[0].messages[1]).toMatchObject({ role: 'assistant', truncated: true })
  expect(chatReducer(completed, reply)).toEqual(completed)
  const next = prepareTurn({ ...completed.sessions[0], draft: 'Next' }, 'second', 2)!
  const sending = chatReducer(completed, { type: 'submit', session: next.session })
  expect(chatReducer(sending, reply)).toEqual(sending)
  const failed = chatReducer(sending, {
    ...reply, requestId: 'second', result: { ok: true, value: { content: '  ', finish_reason: null } }
  })
  expect(failed.sessions[0]).toMatchObject({ error: 'empty', requestId: null, draft: 'Next' })
  const retry = prepareTurn(failed.sessions[0], 'retry', 3)!
  expect(retry.request).toEqual(next.request)
  expect(retry.session.messages).toEqual(next.session.messages)
  const other = chatReducer(chatReducer(failed, { type: 'submit', session: retry.session }), {
    type: 'create', id: 'b', now: 4
  })
  const done = chatReducer(other, { ...reply, requestId: 'retry' })
  expect(done.sessions[0]).toEqual(other.sessions[0])
  expect(done.selectedId).toBe('b')
  expect(new Set(done.sessions[1].messages.map(message => message.id)).size).toBe(4)
})

it('derives groups, a short title and the latest preview from session data', () => {
  const now = new Date(2026, 5, 2, 12).getTime()
  const [newChat] = chatReducer(initialState(), { type: 'create', id: 'a', now }).sessions
  const groups = groupSessions([newChat, {
    ...newChat, id: 'b', updatedAt: now - 86400000,
    messages: [
      { id: '1', role: 'user', content: '🍊'.repeat(40) },
      { id: '2', role: 'assistant', modelName: 'Model', content: 'Two\nlines' }
    ]
  }], now)
  expect(groups).toMatchObject([
    { label: 'Today', sessions: [{ title: 'New chat', preview: '' }] },
    { label: 'Yesterday', sessions: [{ title: '🍊'.repeat(36) + '…', preview: 'Two lines' }] }
  ])
})
