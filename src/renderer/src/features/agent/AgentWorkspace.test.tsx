import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { AgentWorkspace } from './index'

it('coordinates the task progress list and details without changing the selected task', async () => {
  const user = userEvent.setup()
  render(<AgentWorkspace />)

  await user.click(screen.getByRole('button', { name: /Evaluate retrieval baseline 2 of 3 subtasks complete/ }))
  await user.click(screen.getByRole('button', { name: 'Open task details' }))
  expect(screen.getByLabelText('Task progress details')).toHaveTextContent('2 of 3 complete')
  expect(screen.getByText('Five misses remain')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Close task details' }))
  expect(screen.queryByLabelText('Task progress details')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Evaluate retrieval baseline' })).toBeVisible()

  await user.click(screen.getByRole('button', { name: /Check references/ }))
  expect(screen.queryByRole('button', { name: /task details/i })).not.toBeInTheDocument()
})
