import { render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ChatDetails } from './ChatDetails'
import type { ChatDetailsData } from './types'

it.each([[2, 3], [1, 4]])('derives %d of %d complete from the supplied subtasks', (complete, total) => {
  const details: ChatDetailsData = {
    category: 'Sample experiment',
    title: 'Sample details',
    subtasks: Array.from({ length: total }, (_, index) => ({
      name: `Subtask ${index + 1}`,
      description: `Description ${index + 1}`,
      status: index < complete ? 'done' : 'working'
    }))
  }
  render(<ChatDetails details={details} onClose={vi.fn()} />)

  expect(screen.getByRole('heading', { name: details.title })).toBeVisible()
  expect(screen.getByText(`${complete} of ${total} complete`)).toBeVisible()
  expect(screen.getByText(`Description ${total}`)).toBeVisible()
  const progress = screen.getByRole('progressbar', { name: 'Subtask progress' })
  expect(progress).toHaveAttribute('aria-valuetext', `${complete} of ${total} subtasks complete`)
  expect(progress).toHaveAttribute('aria-valuenow', String(complete))
  expect(progress).toHaveAttribute('aria-valuemax', String(total))
  expect(progress.children).toHaveLength(total)
  expect(within(screen.getByRole('list')).getAllByText('Done')).toHaveLength(complete)
})
