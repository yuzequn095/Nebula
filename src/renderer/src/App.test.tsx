import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('Nebula desktop shell', () => {
  it('supports keyboard navigation between workspaces', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.tab()
    expect(screen.getByRole('button', { name: 'Chat' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Agent' })).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(screen.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
  })

  it('keeps the selected session and draft while switching workspaces', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'New conversation' }))
    await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
    const draft = screen.getByRole('textbox', { name: 'Message draft' })
    await user.type(draft, 'Keep this draft')

    await user.click(screen.getByRole('button', { name: 'Agent' }))
    expect(screen.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Chat' }))

    expect(screen.getByRole('heading', { name: 'Ask a model anything' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'New chat', pressed: true })).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Message draft' })).toHaveValue('Keep this draft')
  })
})
