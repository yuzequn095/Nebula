import { act, render, screen, within } from '@testing-library/react'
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
  const alert = await screen.findByRole('alert')
  expect(alert).toBeVisible()
  expect(alert).toHaveTextContent(/Python and Daedalus Gateway/)
  expect(alert).not.toHaveTextContent(/NEBULA_|restart/i)
  expect(client.listModels).toHaveBeenCalledOnce()
  expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('menuitem', { name: model.family })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(client.listModels).toHaveBeenCalledTimes(2)
  await user.click(document.body)
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(onSelect).not.toHaveBeenCalled()
})

it('offers a retry when the catalog is empty without choosing a default', async () => {
  const { user, client, onSelect, trigger } = setup()
  client.listModels.mockResolvedValueOnce({ ok: true, value: [] })
  await user.click(trigger)
  expect(await screen.findByText(/No models available/i)).toBeVisible()
  expect(screen.queryByRole('menuitem')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('menuitem', { name: model.family })).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()
})

it('navigates siblings with wraparound and distinguishes equal names by ID', async () => {
  const { user, client, onSelect, trigger } = setup()
  const second = { ...model, id: 'qwen/second' }
  client.listModels.mockResolvedValueOnce({ ok: true, value: [model, second] })
  await user.click(trigger)
  await user.click(await screen.findByRole('menuitem', { name: model.family }))
  const items = screen.getAllByRole('menuitem', { name: model.name })
  expect(items[0]).toHaveFocus()
  await user.keyboard('{ArrowUp}')
  expect(items[1]).toHaveFocus()
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(second)
})

it('groups families in first-seen order and returns focus to the expanded family', async () => {
  const { user, client, onSelect, trigger } = setup()
  const other = { id: 'alpha/test', family: 'Alpha', name: 'Test' }
  const last = { ...model, id: 'qwen/next', name: 'Another' }
  client.listModels.mockResolvedValueOnce({ ok: true, value: [model, other, last] })
  await user.click(trigger)
  const families = await screen.findAllByRole('menuitem')
  expect(families.map(item => item.textContent)).toEqual([model.family, other.family])
  await user.keyboard('{ArrowRight}')
  const menu = within(screen.getByRole('menu', { name: model.family }))
  expect(menu.getAllByRole('menuitem').map(item => item.textContent)).toEqual([model.name, last.name])
  await user.keyboard('{ArrowLeft}{ArrowDown}{ArrowRight}')
  expect(screen.getByRole('menuitem', { name: other.name })).toHaveFocus()
  await user.keyboard('{ArrowLeft}')
  expect(families[1]).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()
  await user.keyboard('{Enter}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(other)
})

it('does not reopen or steal focus when a dismissed lookup resolves', async () => {
  const { user, client, trigger } = setup()
  let finish!: () => void
  client.listModels.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ ok: true, value: [model] })
  }))
  await user.click(trigger)
  expect(screen.getByRole('status')).toHaveTextContent('Loading')
  await user.click(document.body)
  await act(async () => finish())
  expect(screen.queryByRole('menu')).toBeNull()
  expect(trigger).not.toHaveFocus()
})
