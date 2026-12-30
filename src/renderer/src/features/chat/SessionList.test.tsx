import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SessionList } from './SessionList'

it('renders a supplied session group and keeps New available when the list is empty', async () => {
  const user = userEvent.setup()
  const onNew = vi.fn()
  const onSelect = vi.fn()
  const { rerender } = render(
    <SessionList
      groups={[{
        label: 'Earlier',
        sessions: [{
          id: 'sample',
          title: 'Sample session',
          preview: 'Sample preview',
          time: '1d',
          tone: 'done'
        }]
      }]}
      selectedId="sample"
      onSelect={onSelect}
      onNew={onNew}
    />
  )

  expect(screen.getByRole('heading', { name: 'Earlier' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: /Sample session/, pressed: true }))
  expect(onSelect).toHaveBeenCalledWith('sample')

  rerender(<SessionList groups={[]} selectedId={null} onSelect={onSelect} onNew={onNew} />)
  expect(screen.queryByRole('button', { name: /Sample session/ })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'New conversation' }))
  expect(onNew).not.toHaveBeenCalled()
  await user.click(screen.getByRole('menuitem', { name: 'Chat' }))
  expect(onNew).toHaveBeenCalledOnce()
})
