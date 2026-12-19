export type ThemeChoice = 'system' | 'light' | 'dark'
export type AppearanceVariant = 'light' | 'dark'

export function resolveWorkspaceTheme(
  choice: ThemeChoice,
  systemUsesDark: boolean
): AppearanceVariant {
  if (choice === 'system') {
    return systemUsesDark ? 'dark' : 'light'
  }

  return choice
}

export function selectSystemIcon(systemUsesDark: boolean): AppearanceVariant {
  return systemUsesDark ? 'dark' : 'light'
}
