import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { AgentWorkspace } from './index'
import { projects, tasks } from './test/fixtures'

it('starts without sample projects or dependent tasks', () => {
  render(<AgentWorkspace />)

  const sidebar = screen.getByLabelText('Agent projects and tasks')
  expect(within(sidebar).queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
})

it('leaves supplied projects unselected until keyboard activation', async () => {
  const user = userEvent.setup()
  render(<AgentWorkspace projects={projects} />)

  expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument()
  await user.tab()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('button', { name: /Nebula/, pressed: true })).toHaveFocus()
})

it('coordinates the task progress list and details without changing the selected task', async () => {
  const user = userEvent.setup()
  render(<AgentWorkspace tasks={tasks} />)

  expect(screen.getByRole('heading', { name: 'Choose a task to inspect' })).toBeVisible()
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
