import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { useWorkspaceTheme } from '../../useWorkspaceTheme'
import { SettingsWorkspace } from './index'

function AppearanceSettings() {
  const [choice, setChoice] = useWorkspaceTheme()
  return <SettingsWorkspace choice={choice} onChange={setChoice} />
}

it('follows system changes, supports overrides and resumes following System', async () => {
  const user = userEvent.setup()
  const query = Object.assign(new EventTarget(), { matches: false }) as MediaQueryList
  const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue(query)

  function changeSystem(matches: boolean) {
    Object.assign(query, { matches })
    act(() => { query.dispatchEvent(new Event('change')) })
  }

  try {
    const { unmount } = render(<AppearanceSettings />)
    const theme = document.documentElement
    expect(screen.getByRole('radio', { name: /^System/, checked: true })).toBeVisible()
    expect(theme).toHaveAttribute('data-theme', 'light')

    changeSystem(true)
    expect(theme).toHaveAttribute('data-theme', 'dark')
    await user.click(screen.getByRole('radio', { name: /^Light/ }))
    expect(theme).toHaveAttribute('data-theme', 'light')
    await user.click(screen.getByRole('radio', { name: /^Dark/ }))
    changeSystem(false)
    expect(theme).toHaveAttribute('data-theme', 'dark')
    await user.click(screen.getByRole('radio', { name: /^System/ }))
    expect(theme).toHaveAttribute('data-theme', 'light')
    expect(screen.getByRole('region', { name: 'App icon' })).toHaveTextContent('System controlled')

    unmount()
    changeSystem(true)
    expect(theme).toHaveAttribute('data-theme', 'light')
  } finally {
    matchMedia.mockRestore()
  }
})
