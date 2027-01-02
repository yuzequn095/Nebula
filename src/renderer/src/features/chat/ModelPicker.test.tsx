import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { ChatClient } from '../../../../shared/chat'
import { ModelPicker } from './ModelPicker'
import { deepseek, model, other, sibling } from './chatOptions.fixture'

function setup() {
  const user = userEvent.setup()
  const listModels = vi.fn<ChatClient['listModels']>().mockResolvedValue({ ok: true, value: [model] })
  const client = { listModels, send: vi.fn<ChatClient['send']>() }
  const onSelect = vi.fn()
  render(
    <ModelPicker client={client} sessionId="a" selection={null} disabled={false} onOpenChange={vi.fn()}
      onSelect={onSelect} onRefresh={vi.fn()} />
  )
  const trigger = screen.getByRole('button', { name: 'Select model' })
  return { user, client, onSelect, trigger }
}

it('requires a specific model even when the catalog has only one option', async () => {
  const { user, client, onSelect, trigger } = setup()
  await user.click(trigger)
  const family = await screen.findByRole('menuitem', { name: model.familyName })
  expect(screen.queryByRole('menuitem', { name: model.modelName })).not.toBeInTheDocument()
  await user.click(family)
  expect(onSelect).not.toHaveBeenCalled()
  await user.click(screen.getByRole('menuitem', { name: model.modelName }))
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model })
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(client.send).not.toHaveBeenCalled()
})

it('returns focus on Escape and supports keyboard selection through both levels', async () => {
  const { user, onSelect, trigger } = setup()
  await user.tab()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('menuitem', { name: model.familyName })).toHaveFocus()
  await user.keyboard('{ArrowRight}')
  expect(screen.getByRole('menuitem', { name: model.modelName })).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()

  await user.keyboard('{Enter}')
  await screen.findByRole('menuitem', { name: model.familyName })
  await user.keyboard('{ArrowRight}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model })
})

it('asks for confirmation, lists only native levels in order and cancels a first choice', async () => {
  const { user, client, onSelect, trigger } = setup()
  client.listModels.mockResolvedValue({ ok: true, value: [deepseek] })
  await user.click(trigger)
  await user.click(await screen.findByRole('menuitem', { name: deepseek.familyName }))
  await user.click(screen.getByRole('menuitem', { name: deepseek.modelName }))
  const menu = within(screen.getByRole('menu', { name: 'Effort' }))
  expect(menu.getAllByRole('menuitem').map(item => item.getAttribute('aria-label')))
    .toEqual(['Default', 'None (Off)', 'Low', 'High', 'Max'])
  const first = menu.getByRole('menuitem', { name: 'Default' })
  expect(first).toHaveFocus()
  expect(first).toHaveAccessibleDescription('Use the service default')
  expect(first).toHaveAttribute('aria-current', 'false')
  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(screen.queryByRole('menu')).toBeNull()
  expect(onSelect).not.toHaveBeenCalled()
  expect(client.send).not.toHaveBeenCalled()
})

it('offers Default even for one native level, restores focus on Back and preserves its exact value', async () => {
  const { user, client, onSelect, trigger } = setup()
  const single = { ...sibling, supportedEfforts: ['Native+β'] }
  client.listModels.mockResolvedValue({ ok: true, value: [model, single] })
  await user.click(trigger)
  await screen.findByRole('menuitem', { name: model.familyName })
  await user.keyboard('{ArrowRight}{ArrowDown}{ArrowRight}')
  expect(screen.getAllByRole('menuitem')).toHaveLength(2)
  expect(screen.getByRole('menuitem', { name: 'Default' })).toHaveFocus()
  await user.keyboard('{ArrowLeft}')
  expect(screen.getByRole('menuitem', { name: single.modelName })).toHaveFocus()
  await user.keyboard('{Enter}')
  await user.click(screen.getByRole('button', { name: 'Back to models' }))
  expect(screen.getByRole('menuitem', { name: single.modelName })).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()
  await user.keyboard('{Enter}{ArrowDown}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model: single, effort: 'Native+β' })
})

it('retries a failed lookup on demand and dismisses on outside click', async () => {
  const { user, client, onSelect, trigger } = setup()
  client.listModels.mockResolvedValueOnce({ ok: false, error: 'configuration' })
  await user.click(trigger)
  const alert = await screen.findByRole('alert')
  expect(alert).toBeVisible()
  expect(alert).toHaveTextContent(/update Daedalus Gateway/i)
  expect(alert).not.toHaveTextContent(/NEBULA_|restart/i)
  expect(client.listModels).toHaveBeenCalledOnce()
  expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('menuitem', { name: model.familyName })).toBeVisible()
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
  expect(await screen.findByRole('menuitem', { name: model.familyName })).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()
})

it('navigates siblings with wraparound and distinguishes equal names by ID', async () => {
  const { user, client, onSelect, trigger } = setup()
  const second = { ...sibling, modelName: model.modelName }
  client.listModels.mockResolvedValueOnce({ ok: true, value: [model, second] })
  await user.click(trigger)
  await user.click(await screen.findByRole('menuitem', { name: model.familyName }))
  const items = screen.getAllByRole('menuitem', { name: model.modelName })
  expect(items[0]).toHaveFocus()
  await user.keyboard('{ArrowUp}')
  expect(items[1]).toHaveFocus()
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model: second })
})

it('groups families in first-seen order and returns focus to the expanded family', async () => {
  const { user, client, onSelect, trigger } = setup()
  client.listModels.mockResolvedValueOnce({ ok: true, value: [model, other, sibling] })
  await user.click(trigger)
  const families = await screen.findAllByRole('menuitem')
  expect(families.map(item => item.textContent)).toEqual([model.familyName, other.familyName])
  await user.keyboard('{ArrowRight}')
  const menu = within(screen.getByRole('menu', { name: model.familyName }))
  expect(menu.getAllByRole('menuitem').map(item => item.textContent)).toEqual([model.modelName, sibling.modelName])
  await user.keyboard('{ArrowLeft}{ArrowDown}{ArrowRight}')
  expect(screen.getByRole('menuitem', { name: other.modelName })).toHaveFocus()
  await user.keyboard('{ArrowLeft}')
  expect(families[1]).toHaveFocus()
  expect(onSelect).not.toHaveBeenCalled()
  await user.keyboard('{Enter}{Enter}')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model: other })
})

it('uses family IDs even for equal display labels and discovers new options on reopen', async () => {
  const { user, client, trigger, onSelect } = setup()
  await user.click(trigger)
  await screen.findByRole('menuitem', { name: model.familyName })
  await user.keyboard('{Escape}')
  const added = { ...other, familyName: model.familyName }
  client.listModels.mockResolvedValueOnce({ ok: true, value: [model, added] })
  await user.click(trigger)
  const families = await screen.findAllByRole('menuitem', { name: model.familyName })
  expect(families).toHaveLength(2)
  await user.click(families[1])
  expect(screen.queryByRole('menuitem', { name: model.modelName })).toBeNull()
  await user.click(screen.getByRole('menuitem', { name: added.modelName }))
  expect(onSelect).toHaveBeenCalledExactlyOnceWith({ model: added })
  expect(client.listModels).toHaveBeenCalledTimes(2)
})

it('waits for a dismissed query before opening a fresh catalog and ignores its stale result', async () => {
  const { user, client, trigger } = setup()
  let finish!: () => void
  client.listModels.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ ok: true, value: [model] })
  })).mockResolvedValueOnce({ ok: true, value: [other] })
  await user.click(trigger)
  await user.keyboard('{ArrowDown}{Escape}')
  await user.click(trigger)
  expect(client.listModels).toHaveBeenCalledOnce()
  await act(async () => finish())
  expect(await screen.findByRole('menuitem', { name: other.familyName })).toHaveFocus()
  expect(screen.queryByRole('menuitem', { name: model.familyName })).toBeNull()
  expect(client.listModels).toHaveBeenCalledTimes(2)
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
