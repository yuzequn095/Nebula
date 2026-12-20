import { type AppearanceVariant, resolveWorkspaceTheme } from '../../shared/appearance'
import { fixedColors, themeColors } from '../../shared/theme/colors'
import { chatTitleWeight, fonts } from '../../shared/theme/typography'

export const systemThemeQuery = '(prefers-color-scheme: dark)'

function declarations(values: Record<string, string>) {
  return Object.entries(values).map(([name, value]) => `--${name}: ${value};`).join('\n')
}

function themeDeclarations(variant: AppearanceVariant) {
  return declarations({
    ...themeColors[variant],
    'title-font': fonts.title[variant],
    'chat-title-weight': chatTitleWeight[variant]
  })
}

export function installTheme() {
  const tokens = document.createElement('style')
  tokens.textContent = `
    :root {
      ${declarations({ ...fixedColors, 'body-font': fonts.body, 'mono-font': fonts.mono })}
      ${themeDeclarations('light')}
    }
    :root[data-theme='dark'] {
      ${themeDeclarations('dark')}
    }
  `
  document.head.append(tokens)
  document.documentElement.dataset.theme = resolveWorkspaceTheme(
    'system',
    window.matchMedia(systemThemeQuery).matches
  )
}
