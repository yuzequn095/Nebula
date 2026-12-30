import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ChatWorkspace } from './index'
import type { ChatSession } from './types'

const sessions: ChatSession[] = ['Retrieval baseline', 'Compare prompts'].map((title, index) => ({
  id: String(index), updatedAt: 100, draft: '', model: null, requestId: null,
  messages: [{ id: 'first', role: 'user', content: title }],
  details: index === 0 ? { category: 'Experiment', title, subtasks: [] } : undefined
}))

async function createChat(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'New conversation' }))
  await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
}

it('starts with New conversation and no sessions or date headings', () => {
  render(<ChatWorkspace />)
  const list = within(screen.getByLabelText('Chat sessions'))
  expect(list.getAllByRole('button')).toEqual([list.getByRole('button', { name: 'New conversation' })])
  expect(list.queryByRole('heading')).toBeNull()
})

it('loads models only on demand and restores each session’s model and draft', async () => {
  const user = userEvent.setup()
  const model = { family: 'Qwen', id: 'qwen/qwen3-1.7b', name: 'Qwen3-1.7B' }
  const client = { listModels: vi.fn().mockResolvedValue({ ok: true, value: [model] }), send: vi.fn() }
  render(<ChatWorkspace client={client} />)

  await createChat(user)
  expect(client.listModels).not.toHaveBeenCalled()
  const draft = screen.getByRole('textbox')
  await user.type(draft, '保留草稿')
  await user.click(screen.getByRole('button', { name: 'Select model' }))
  await user.click(await screen.findByRole('menuitem', { name: model.family }))
  await user.click(screen.getByRole('menuitem', { name: model.name }))
  expect(draft).toHaveFocus()
  expect(draft).toHaveValue('保留草稿')
  await createChat(user)
  expect(screen.getByRole('button', { name: 'Select model' })).toBeEnabled()
  await user.click(screen.getByRole('button', { name: 'New chat', pressed: false }))
  expect(screen.getByRole('button', { name: model.name })).toBeVisible()
  expect(draft).toHaveValue('保留草稿')
  expect(client.send).not.toHaveBeenCalled()
})

it('shows the welcome heading and draft starters only outside a conversation', async () => {
  const user = userEvent.setup()
  render(<ChatWorkspace sessions={sessions} />)

  const welcome = () => screen.getByRole('heading', { level: 1, name: 'Ask a model anything' })
  const starters = () => screen.queryByLabelText('Draft starters')
  expect(welcome()).toBeVisible()
  expect(starters()).toBeVisible()

  await user.click(screen.getByRole('button', { name: /Retrieval baseline/ }))
  expect(screen.queryByRole('heading', { name: 'Ask a model anything' })).toBeNull()
  expect(starters()).toBeNull()
  await createChat(user)
  expect(welcome()).toBeVisible()
  expect(starters()).toBeVisible()
})

it('opens and closes details while keeping the session selected', async () => {
  const user = userEvent.setup()
  render(<ChatWorkspace sessions={sessions} />)

  await user.click(screen.getByRole('button', { name: /Retrieval baseline/ }))
  await user.click(screen.getByRole('button', { name: 'Open details' }))
  expect(screen.getByLabelText('Subtask details')).toBeInTheDocument()

  await user.click(screen.getAllByRole('button', { name: 'Close details' })[0])
  expect(screen.queryByLabelText('Subtask details')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Retrieval baseline', pressed: true })).toBeVisible()
  expect(within(screen.getByRole('main')).queryByRole('heading')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Open details' }))
  await user.click(screen.getByRole('button', { name: /Compare prompts/ }))
  expect(screen.queryByRole('button', { name: /details/i })).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Subtask details')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: /Retrieval baseline/ }))
  await user.click(screen.getByRole('button', { name: 'Open details' }))
  await createChat(user)
  expect(screen.getByRole('heading', { name: 'Ask a model anything' })).toBeVisible()
  expect(screen.queryByLabelText('Subtask details')).not.toBeInTheDocument()
})

it('fills an editable draft when a welcome shortcut is selected', async () => {
  const user = userEvent.setup()
  render(<ChatWorkspace />)

  await user.click(screen.getByRole('button', { name: 'Summarize a paper' }))
  const draft = screen.getByRole('textbox', { name: 'Message draft' })
  expect(draft).toHaveValue('Summarize a paper')
  await user.type(draft, ' in English')
  expect(draft).toHaveValue('Summarize a paper in English')

  await createChat(user)
  expect(draft).toHaveFocus()
  expect(draft).toHaveValue('Summarize a paper in English')
  await createChat(user)
  expect(draft).toHaveValue('')
  const rows = screen.getAllByRole('button', { name: 'New chat' })
  expect(rows).toHaveLength(2)
  expect(rows[0]).toHaveAttribute('aria-pressed', 'true')
  await user.type(draft, '第二个')
  await user.click(rows[1])
  expect(draft).toHaveValue('Summarize a paper in English')
  await user.click(rows[0])
  expect(draft).toHaveValue('第二个')
})
