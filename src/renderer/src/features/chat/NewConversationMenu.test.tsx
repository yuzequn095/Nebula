import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { NewConversationMenu } from './NewConversationMenu'

it('creates only when Chat is chosen and dismisses on outside click or toggle', async () => {
  const user = userEvent.setup()
  const onNew = vi.fn()
  render(<NewConversationMenu onNew={onNew} />)
  const trigger = screen.getByRole('button', { name: 'New conversation' })
  expect(within(trigger).getByText('New')).toBeVisible()
  expect(screen.queryByText('Chat')).toBeNull()

  await user.click(trigger)
  expect(screen.getAllByRole('menuitem')).toHaveLength(1)
  await user.click(document.body)
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  await user.click(trigger)
  await user.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'false')

  await user.click(trigger)
  expect(onNew).not.toHaveBeenCalled()
  await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
  expect(onNew).toHaveBeenCalledOnce()
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
})

it('focuses Chat on open and lets keyboard users cancel, confirm or tab away', async () => {
  const user = userEvent.setup()
  const onNew = vi.fn()
  render(<><NewConversationMenu onNew={onNew} /><button>Next</button></>)
  const trigger = screen.getByRole('button', { name: 'New conversation' })

  await user.tab()
  await user.keyboard('{ArrowDown}')
  expect(screen.getByRole('menuitem', { name: 'Chat' })).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  await user.keyboard('{Enter}')
  await user.tab({ shift: true })
  expect(trigger).toHaveFocus()
  await user.keyboard('{Enter}')
  await user.tab()
  expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus()
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(onNew).not.toHaveBeenCalled()

  await user.tab({ shift: true })
  await user.keyboard('{Enter}{Enter}')
  expect(onNew).toHaveBeenCalledOnce()
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

it('opens the category menu from the displayed shortcut only while Chat is visible', async () => {
  const user = userEvent.setup()
  const onNew = vi.fn()
  const view = (hidden: boolean) => (
    <section hidden={hidden}><NewConversationMenu onNew={onNew} /></section>
  )
  const { rerender, unmount } = render(view(false))
  const trigger = screen.getByRole('button', { name: 'New conversation' })
  const mac = navigator.platform.startsWith('Mac')
  expect(trigger).toHaveAttribute('aria-keyshortcuts', mac ? 'Meta+N' : 'Control+N')
  expect(within(trigger).getByText(mac ? '⌘N' : 'Ctrl N')).toBeVisible()
  const shortcut = { key: 'n', ctrlKey: !mac, metaKey: mac }

  rerender(view(true))
  expect(fireEvent.keyDown(window, shortcut)).toBe(true)
  rerender(view(false))
  expect(fireEvent.keyDown(window, { ...shortcut, shiftKey: true })).toBe(true)
  expect(screen.queryByRole('menu')).toBeNull()
  expect(fireEvent.keyDown(window, shortcut)).toBe(false)
  expect(screen.getByRole('menuitem', { name: 'Chat' })).toHaveFocus()
  expect(onNew).not.toHaveBeenCalled()
  await user.keyboard('{Enter}')
  expect(onNew).toHaveBeenCalledOnce()
  unmount()
  expect(fireEvent.keyDown(window, shortcut)).toBe(true)
})
