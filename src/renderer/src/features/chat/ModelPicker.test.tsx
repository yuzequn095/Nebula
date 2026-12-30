import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { ChatClient } from '../../../../shared/chat'
import { ModelPicker } from './ModelPicker'

const model = { id: 'qwen/qwen3-1.7b', family: 'Qwen', name: 'Qwen3-1.7B' }

function setup() {
  const user = userEvent.setup()
  const listModels = vi.fn<ChatClient['listModels']>().mockResolvedValue({ ok: true, value: [model] })
  const client = { listModels, send: vi.fn<ChatClient['send']>() }
  const onSelect = vi.fn()
  render(<ModelPicker client={client} model={null} disabled={false} onSelect={onSelect} />)
  const trigger = screen.getByRole('button', { name: 'Select model' })
  return { user, client, onSelect, trigger }
}

it('requires a specific model even when the catalog has only one option', async () => {
  const { user, client, onSelect, trigger } = setup()
  await user.click(trigger)
  const family = await screen.findByRole('menuitem', { name: model.family })
  expect(screen.queryByRole('menuitem', { name: model.name })).not.toBeInTheDocument()
  await user.click(family)
  expect(onSelect).not.toHaveBeenCalled()
  await user.click(screen.getByRole('menuitem', { name: model.name }))
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(model)
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(client.send).not.toHaveBeenCalled()
})

it('returns focus on Escape and supports keyboard selection through both levels', async () => {
  const { user, onSelect, trigger } = setup()
  await user.tab()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('menuitem', { name: model.family })).toHaveFocus()
  await user.keyboard('{ArrowRight}')
  expect(screen.getByRole('menuitem', { name: model.name })).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()

  await user.keyboard('{Enter}')
  await screen.findByRole('menuitem', { name: model.family })
  await user.keyboard('{ArrowRight}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(model)
})

it('retries a failed lookup on demand and dismisses on outside click', async () => {
  const { user, client, onSelect, trigger } = setup()
  client.listModels.mockResolvedValueOnce({ ok: false, error: 'configuration' })
  await user.click(trigger)
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(client.listModels).toHaveBeenCalledOnce()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('menuitem', { name: model.family })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(client.listModels).toHaveBeenCalledTimes(2)
  await user.click(document.body)
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(onSelect).not.toHaveBeenCalled()
})
