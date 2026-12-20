const body = "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"

export const fonts = {
  body,
  title: { light: "Georgia, 'Times New Roman', serif", dark: body },
  mono: "'SFMono-Regular', Consolas, 'Liberation Mono', monospace"
} as const

export const chatTitleWeight = { light: '600', dark: '500' } as const
