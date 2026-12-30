import { expect, it } from 'vitest'
import { chatReducer, groupSessions, initialState } from './sessions'

it('keeps a welcome draft only for the first chat and isolates later choices', () => {
  const welcome = chatReducer(initialState(), { type: 'draft', value: 'draft' })
  const first = chatReducer(welcome, { type: 'create', id: 'a', now: 1 })
  const model = { family: 'Family', id: 'one', name: 'Model' }
  const selected = chatReducer(first, { type: 'model', model })
  const next = chatReducer(selected, { type: 'create', id: 'b', now: 1 })
  expect(next.selectedId).toBe('b')
  expect(next.sessions).toMatchObject([
    { id: 'b', draft: '', model: null, requestId: null, messages: [] },
    { id: 'a', draft: 'draft', model }
  ])
  expect(chatReducer(next, { type: 'select', id: 'a' }).selectedId).toBe('a')
  expect(first.sessions[0].model).toBeNull()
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
