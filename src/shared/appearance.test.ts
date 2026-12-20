import { expect, it } from 'vitest'
import { resolveWorkspaceTheme, selectSystemIcon, type ThemeChoice } from './appearance'

it.each([
  [false, 'system', 'light', 'light'],
  [true, 'system', 'dark', 'dark'],
  [false, 'dark', 'dark', 'light'],
  [true, 'light', 'light', 'dark']
] as const)('resolves system dark=%s with workspace choice %s', (systemDark, choice: ThemeChoice, theme, icon) => {
  expect(resolveWorkspaceTheme(choice, systemDark)).toBe(theme)
  expect(selectSystemIcon(systemDark)).toBe(icon)
})
