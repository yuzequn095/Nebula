import { StrictMode } from 'react'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { ChatClient, ChatReply, ChatResult } from '../../../../shared/chat'
import { ChatWorkspace } from './index'
import { model, other, sibling } from './chatOptions.fixture'

const draft = () => screen.getByRole('textbox', { name: 'Message draft' })
const submit = () => screen.getByRole('button', { name: 'Send message' })

function setup(catalog = [model]) {
  const user = userEvent.setup()
  const send = vi.fn<ChatClient['send']>().mockResolvedValue({ ok: true, value: { content: 'Done' } })
  const listModels = vi.fn<ChatClient['listModels']>().mockResolvedValue({ ok: true, value: catalog })
  const client: ChatClient = { listModels, send }
  render(<StrictMode><ChatWorkspace client={client} /></StrictMode>)

  async function createChat(choice = model) {
    await user.click(screen.getByRole('button', { name: 'New conversation' }))
    await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
    await user.click(screen.getByRole('button', { name: 'Select model' }))
    await user.click(await screen.findByRole('menuitem', { name: choice.familyName }))
    await user.click(screen.getByRole('menuitem', { name: choice.modelName }))
  }

  return { user, send, listModels, createChat }
}

it('sends the chosen ID from a second family and restores the choice per chat', async () => {
  const { user, send, createChat } = setup([model, sibling, other])
  await createChat(other)
  expect(draft()).toHaveFocus()
  await user.type(draft(), 'First{Enter}')
  expect(send).toHaveBeenCalledExactlyOnceWith({
    bindingId: other.bindingId, messages: [{ role: 'user', content: 'First' }]
  })
  await createChat()
  expect(screen.getByRole('button', { name: model.modelName })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'First' }))
  expect(screen.getByRole('button', { name: other.modelName })).toBeVisible()
})

it('refreshes names by binding without rewriting replies or silently following a replacement', async () => {
  const { user, createChat, send, listModels } = setup()
  await createChat()
  await user.type(draft(), 'First{Enter}')
  await user.type(draft(), 'Follow up')
  const renamed = { ...model, familyName: 'Revised family', modelName: 'Revised name' }
  listModels.mockResolvedValueOnce({ ok: true, value: [renamed, other] })
  await user.click(screen.getByRole('button', { name: model.modelName }))
  await user.click(await screen.findByRole('menuitem', { name: renamed.familyName }))
  expect(screen.getByRole('menuitem', { name: renamed.modelName })).toHaveAttribute('aria-current', 'true')
  await user.keyboard('{Escape}')
  expect(screen.getAllByRole('article')[1]).toHaveTextContent(model.modelName)
  expect(draft()).toHaveValue('Follow up')

  const replacement = { ...renamed, bindingId: 'different' }
  listModels.mockResolvedValueOnce({ ok: true, value: [replacement] })
  await user.click(screen.getByRole('button', { name: renamed.modelName }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/select a model again/i)
  expect(screen.getByRole('button', { name: 'Select model' })).toBeVisible()
  expect(submit()).toBeDisabled()
  expect(send).toHaveBeenCalledOnce()
  await user.click(screen.getByRole('menuitem', { name: renamed.familyName }))
  await user.click(screen.getByRole('menuitem', { name: renamed.modelName }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(draft()).toHaveValue('Follow up')
  await user.click(submit())
  expect(send).toHaveBeenLastCalledWith({
    bindingId: replacement.bindingId,
    messages: [
      { role: 'user', content: 'First' }, { role: 'assistant', content: 'Done' },
      { role: 'user', content: 'Follow up' }
    ]
  })
})

it('requires an explicit new selection when a binding disappears before sending', async () => {
  const { user, createChat, send, listModels } = setup()
  send.mockResolvedValueOnce({ ok: false, error: 'binding' })
  await createChat()
  await user.type(draft(), 'Question{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent(/select a model again/i)
  expect(draft()).toHaveValue('Question')
  expect(submit()).toBeDisabled()
  listModels.mockResolvedValueOnce({ ok: true, value: [other] })
  await user.click(screen.getByRole('button', { name: 'Select model' }))
  await user.click(await screen.findByRole('menuitem', { name: other.familyName }))
  await user.click(screen.getByRole('menuitem', { name: other.modelName }))
  expect(send).toHaveBeenCalledOnce()
  await user.keyboard('{Enter}')
  expect(send).toHaveBeenNthCalledWith(2, {
    bindingId: other.bindingId, messages: [{ role: 'user', content: 'Question' }]
  })
  expect(screen.getAllByRole('article')).toHaveLength(2)
})

it('preserves a choice through a failed lookup but invalidates it on an empty catalog', async () => {
  const { user, createChat, listModels } = setup()
  await createChat()
  await user.type(draft(), 'Still editing')
  listModels.mockResolvedValueOnce({ ok: false, error: 'bridge' })
    .mockResolvedValueOnce({ ok: true, value: [] })
  await user.click(screen.getByRole('button', { name: model.modelName }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/Gateway/)
  expect(screen.getByRole('button', { name: model.modelName })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('status')).toHaveTextContent(/No models/)
  await user.keyboard('{Escape}')
  expect(screen.getByRole('alert')).toHaveTextContent(/select a model again/i)
  expect(draft()).toHaveValue('Still editing')
  expect(submit()).toBeDisabled()
})

it('does not apply a late lookup to either chat after switching away', async () => {
  const { user, createChat, listModels } = setup([model, other])
  await createChat()
  await user.type(draft(), 'Keep this draft')
  let finish!: () => void
  listModels.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ ok: true, value: [] })
  }))
  await user.click(screen.getByRole('button', { name: model.modelName }))
  await user.click(screen.getByRole('button', { name: 'New conversation' }))
  await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
  await user.click(screen.getByRole('button', { name: 'Select model' }))
  expect(listModels).toHaveBeenCalledTimes(2)
  await act(async () => finish())
  await user.click(await screen.findByRole('menuitem', { name: other.familyName }))
  await user.click(screen.getByRole('menuitem', { name: other.modelName }))
  expect(screen.getByRole('button', { name: other.modelName })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'New chat', pressed: false }))
  expect(screen.getByRole('button', { name: model.modelName })).toBeVisible()
  expect(draft()).toHaveValue('Keep this draft')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('serializes sends across chats and routes a late reply and follow-up history to the originating chat', async () => {
  const { user, send, createChat } = setup()
  let finish!: (result: ChatResult<ChatReply>) => void
  send.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))

  await createChat()
  await user.type(draft(), '  First  {Enter}{Enter}')
  const first = { role: 'user', content: '  First  ' }
  expect(send).toHaveBeenCalledExactlyOnceWith({ bindingId: model.bindingId, messages: [first] })
  expect(screen.getByRole('article')).toHaveTextContent('First')
  expect(screen.getByRole('status')).toBeVisible()

  await createChat()
  await user.type(draft(), '另一题{Enter}')
  expect(submit()).toBeDisabled()
  expect(send).toHaveBeenCalledOnce()
  await user.tab()
  const picker = screen.getByRole('button', { name: model.modelName })
  expect(picker).toHaveFocus()
  await act(async () => finish({ ok: true, value: { content: 'A reply' } }))
  expect(picker).toHaveFocus()
  expect(draft()).toHaveValue('另一题')
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
  expect(submit()).toBeEnabled()
  await user.click(submit())
  expect(send).toHaveBeenNthCalledWith(2, {
    bindingId: model.bindingId, messages: [{ role: 'user', content: '另一题' }]
  })

  await user.click(screen.getByRole('button', { name: 'First' }))
  const messages = screen.getAllByRole('article')
  expect(messages).toHaveLength(2)
  expect(messages[1]).toHaveTextContent(model.modelName)
  expect(messages[1]).toHaveTextContent('A reply')
  await user.type(draft(), '再问{Enter}')
  expect(send).toHaveBeenCalledTimes(3)
  expect(send).toHaveBeenLastCalledWith({
    bindingId: model.bindingId,
    messages: [first, { role: 'assistant', content: 'A reply' }, { role: 'user', content: '再问' }]
  })
})

it('restores failed input without exposing exception details and replaces it on manual retry', async () => {
  const { user, send, createChat } = setup()
  send.mockRejectedValueOnce(new Error('private-bridge-trace'))
  await createChat()
  await user.type(draft(), 'Original{Enter}')
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(document.body).not.toHaveTextContent('private-bridge-trace')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(draft()).toHaveValue('Original')
  expect(send).toHaveBeenCalledOnce()

  await user.clear(draft())
  await user.type(draft(), 'Edited')
  await user.click(submit())
  expect(send).toHaveBeenCalledTimes(2)
  expect(send).toHaveBeenLastCalledWith({
    bindingId: model.bindingId, messages: [{ role: 'user', content: 'Edited' }]
  })
  expect(await within(screen.getByRole('main')).findByText('Done')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  const messages = screen.getAllByRole('article')
  expect(messages).toHaveLength(2)
  expect(messages[0]).toHaveTextContent('Edited')
  expect(messages[0]).not.toHaveTextContent('Original')
})

it('renders partial output literally and preserves line breaks and long words', async () => {
  const { user, send, createChat } = setup()
  const content = '第一行\n<img src=x>\n' + 'long'.repeat(1000)
  send.mockResolvedValueOnce({ ok: true, value: { content, finish_reason: 'length' } })
  await createChat()
  await user.type(draft(), 'Report? Include the details.{Enter}')
  expect(screen.getByRole('button', { name: 'Report?', pressed: true })).toBeVisible()
  expect(within(screen.getByRole('main')).queryByRole('heading')).toBeNull()
  const reply = screen.getAllByRole('article')[1]
  expect(reply.querySelector('p')?.textContent).toBe(content)
  expect(reply.querySelector('img')).toBeNull()
  expect(reply).toHaveTextContent(/truncated/)
})

it('retries the same draft once and accepts a null finish reason', async () => {
  const { user, send, createChat } = setup()
  send.mockResolvedValueOnce({ ok: false, error: 'unavailable' })
    .mockResolvedValueOnce({ ok: true, value: { content: 'Ready', finish_reason: null } })
  await createChat()
  await user.type(draft(), 'Retry me{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent(/model service/i)
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(send.mock.calls[1]).toEqual(send.mock.calls[0])
  expect(screen.getAllByRole('article')).toHaveLength(2)
  expect(screen.getByRole('log')).toHaveTextContent('Ready')
  expect(screen.queryByRole('alert')).toBeNull()
})

it.each(['double click', 'double Enter'])('does not retry an immediate failure on %s', async gesture => {
  const { user, send, createChat } = setup()
  send.mockResolvedValue({ ok: false, error: 'context' })
  await createChat()
  await user.type(draft(), 'Too long')
  if (gesture === 'double click') await user.dblClick(submit())
  else await user.keyboard('{Enter}{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('context limit')
  expect(send).toHaveBeenCalledOnce()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(send).toHaveBeenCalledTimes(2)
})
