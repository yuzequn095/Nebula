import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { selectSystemIcon } from '../../shared/appearance'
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
    await user.click(screen.getByRole('button', { name: 'Chat' }))

    expect(screen.getByRole('heading', { name: 'Retrieval baseline' })).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Message draft' })).toHaveValue('Keep this draft')
  })

  it('opens and closes details without losing the selected session', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Retrieval baseline/ }))
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    expect(screen.getByLabelText('Subtask details')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Close details' })[0])
    expect(screen.queryByLabelText('Subtask details')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Retrieval baseline' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'New conversation' }))
    expect(screen.getByRole('heading', { name: 'Ask a model anything' })).toBeVisible()
    expect(screen.queryByLabelText('Subtask details')).not.toBeInTheDocument()
  })

  it('keeps workspace theme and system icon selection independent', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: /Dark/ }))

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(selectSystemIcon(false)).toBe('light')
  })
})
