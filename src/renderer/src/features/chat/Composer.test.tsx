import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Composer } from './Composer'
import { model } from './chatOptions.fixture'

it('renders in isolation with a controlled draft and disabled sending', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(<Composer
    draft="Sample draft" onChange={onChange} isFollowUp
    onSend={vi.fn()} waiting={false} busy={false}
    needsSelection={false} onRefreshModels={vi.fn()}
    client={{ listModels: vi.fn(), send: vi.fn() }} sessionId={null} selection={null}
    onSelectModel={vi.fn()} onPickingChange={vi.fn()}
  />)

  const input = screen.getByRole('textbox', { name: 'Message draft' })
  expect(input).toHaveValue('Sample draft')
  expect(input).toHaveAttribute('placeholder', 'Ask a follow-up…')
  await user.type(input, '!')
  expect(onChange).toHaveBeenCalledWith('Sample draft!')
  expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Select model' })).toBeDisabled()
})

it('sends from Enter and the button, ignoring IME confirmation, repeats and Shift+Enter', async () => {
  const user = userEvent.setup()
  const onSend = vi.fn()
  const props = {
    draft: '你好', onChange: vi.fn(), isFollowUp: false, client: { listModels: vi.fn(), send: vi.fn() },
    sessionId: 'a', onSelectModel: vi.fn(), onRefreshModels: vi.fn(), needsSelection: false,
    waiting: false, busy: false, onSend, onPickingChange: vi.fn()
  }
  const { rerender } = render(<Composer {...props} selection={null} />)
  const send = screen.getByRole('button', { name: 'Send message' })
  expect(send).toBeDisabled()
  const selection = { model }
  rerender(<Composer {...props} selection={selection} draft="  " />)
  expect(send).toBeDisabled()
  rerender(<Composer {...props} selection={selection} />)
  const input = screen.getByRole('textbox')
  fireEvent.compositionStart(input)
  fireEvent.keyDown(input, { key: 'Enter' })
  fireEvent.compositionEnd(input)
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
  fireEvent.keyDown(input, { key: 'Enter', repeat: true })
  await user.click(input)
  await user.keyboard('{Shift>}{Enter}{/Shift}')
  expect(props.onChange).toHaveBeenCalledWith('你好\n')
  expect(onSend).not.toHaveBeenCalled()
  await user.keyboard('{Enter}')
  expect(onSend).toHaveBeenCalledOnce()
  await user.type(input, '！')
  await user.click(send)
  expect(onSend).toHaveBeenCalledTimes(2)
})
