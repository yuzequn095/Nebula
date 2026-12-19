import { useEffect, useState } from 'react'
import { Bot, MessageCircle, Settings } from 'lucide-react'
import { resolveWorkspaceTheme, type ThemeChoice } from '../../shared/appearance'
import { ChatWorkspace } from './features/chat'
import { AgentWorkspace } from './features/agent'
import { SettingsWorkspace } from './features/settings'
import styles from './App.module.css'

type Workspace = 'chat' | 'agent' | 'settings'

const navigation: Array<{
  id: Exclude<Workspace, 'settings'>
  label: string
  icon: typeof MessageCircle
}> = [
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'agent', label: 'Agent', icon: Bot }
]

export function App() {
  const [workspace, setWorkspace] = useState<Workspace>('chat')
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('system')
  const [systemUsesDark, setSystemUsesDark] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
  const resolvedTheme = resolveWorkspaceTheme(themeChoice, systemUsesDark)

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = (event: MediaQueryListEvent) => setSystemUsesDark(event.matches)
    query.addEventListener('change', updateSystemTheme)
    return () => query.removeEventListener('change', updateSystemTheme)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  return (
    <div className={styles.shell}>
      <nav className={styles.rail} aria-label="Workspace navigation">
        <div className={styles.brandMark} aria-label="Nebula">
          N
        </div>
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            className={`${styles.navButton} ${workspace === id ? styles.active : ''}`}
            type="button"
            key={id}
            aria-label={label}
            aria-current={workspace === id ? 'page' : undefined}
            onClick={() => setWorkspace(id)}
          >
            <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
        <div className={styles.railSpacer} />
        <button
          className={`${styles.navButton} ${workspace === 'settings' ? styles.active : ''}`}
          type="button"
          aria-label="Settings"
          aria-current={workspace === 'settings' ? 'page' : undefined}
          onClick={() => setWorkspace('settings')}
        >
          <Settings size={19} strokeWidth={1.7} aria-hidden="true" />
          <span>Settings</span>
        </button>
      </nav>

      <div className={styles.workspaceHost}>
        <section className={styles.workspaceView} hidden={workspace !== 'chat'}>
          <ChatWorkspace />
        </section>
        <section className={styles.workspaceView} hidden={workspace !== 'agent'}>
          <AgentWorkspace />
        </section>
        <section className={styles.workspaceView} hidden={workspace !== 'settings'}>
          <SettingsWorkspace choice={themeChoice} onChange={setThemeChoice} />
        </section>
      </div>
    </div>
  )
}
