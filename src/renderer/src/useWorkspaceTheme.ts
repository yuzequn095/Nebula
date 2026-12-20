import { useLayoutEffect, useState } from 'react'
import { resolveWorkspaceTheme, type ThemeChoice } from '../../shared/appearance'
import { systemThemeQuery } from './theme'

export function useWorkspaceTheme() {
  const [choice, setChoice] = useState<ThemeChoice>('system')

  useLayoutEffect(() => {
    const query = window.matchMedia(systemThemeQuery)
    const update = () => {
      document.documentElement.dataset.theme = resolveWorkspaceTheme(choice, query.matches)
    }

    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [choice])

  return [choice, setChoice] as const
}
