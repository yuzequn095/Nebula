const palette = {
  linen: '#ecebe6',
  charcoal: '#171614',
  ink: '36 38 42',
  ivory: '239 233 220',
  lightAccent: '84 111 96',
  darkAccent: '145 169 148',
  darkMuted: '#aaa59a'
} as const

export const themeColors = {
  light: {
    rail: '#e5e4de',
    panel: '#f1f0eb',
    workspace: palette.linen,
    surface: '#f7f6f2',
    'surface-strong': '#ffffff',
    text: `rgb(${palette.ink})`,
    muted: '#777975',
    faint: '#a3a49f',
    line: `rgb(${palette.ink} / 0.1)`,
    'line-strong': `rgb(${palette.ink} / 0.18)`,
    accent: `rgb(${palette.lightAccent})`,
    'accent-soft': `rgb(${palette.lightAccent} / 0.12)`,
    shadow: '0 12px 30px rgba(40, 37, 31, 0.08)'
  },
  dark: {
    rail: '#131210',
    panel: '#1a1917',
    workspace: palette.charcoal,
    surface: '#21201d',
    'surface-strong': '#292723',
    text: `rgb(${palette.ivory})`,
    muted: palette.darkMuted,
    faint: '#77736b',
    line: `rgb(${palette.ivory} / 0.09)`,
    'line-strong': `rgb(${palette.ivory} / 0.17)`,
    accent: `rgb(${palette.darkAccent})`,
    'accent-soft': `rgb(${palette.darkAccent} / 0.13)`,
    shadow: '0 18px 40px rgba(0, 0, 0, 0.2)'
  }
} as const

export const fixedColors = {
  'status-active': '#d16f45',
  'status-waiting': '#d0a455',
  'preview-light-rail': themeColors.light.rail,
  'preview-dark-rail': themeColors.dark.rail,
  'preview-light-workspace': themeColors.light.workspace,
  'preview-dark-workspace': themeColors.dark.workspace,
  'preview-light-ink': '#8b8d88',
  'preview-dark-ink': palette.darkMuted
} as const
