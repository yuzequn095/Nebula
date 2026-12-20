import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Composer } from './Composer'

it('renders in isolation with a controlled draft and disabled sending', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(<Composer draft="Sample draft" onChange={onChange} isFollowUp />)

  const input = screen.getByRole('textbox', { name: 'Message draft' })
  expect(input).toHaveValue('Sample draft')
  expect(input).toHaveAttribute('placeholder', 'Ask Noema a follow-up…')
  await user.type(input, '!')
  expect(onChange).toHaveBeenCalledWith('Sample draft!')
  expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
})
