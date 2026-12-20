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

    expect(screen.getByRole('heading', { name: 'Choose a task to inspect' })).toBeVisible()
  })

  it('keeps chat selection and draft while switching workspaces', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Retrieval baseline/ }))
    const draft = screen.getByRole('textbox', { name: 'Message draft' })
    await user.type(draft, 'Keep this draft')

    await user.click(screen.getByRole('button', { name: 'Agent' }))
    await user.click(screen.getByRole('button', { name: /Evaluate retrieval baseline/ }))
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Chat' }))

    expect(screen.getByRole('heading', { name: 'Retrieval baseline' })).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Message draft' })).toHaveValue('Keep this draft')

    await user.click(screen.getByRole('button', { name: 'Agent' }))
    expect(screen.getByRole('heading', { name: 'Evaluate retrieval baseline' })).toBeVisible()
  })
})
