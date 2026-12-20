import { useState } from 'react'
import { ChatWorkspace } from './features/chat'
import { AgentWorkspace } from './features/agent'
import { SettingsWorkspace } from './features/settings'
import { NavigationRail, type Workspace } from './NavigationRail'
import { useWorkspaceTheme } from './useWorkspaceTheme'
import styles from './App.module.css'

export function App() {
  const [workspace, setWorkspace] = useState<Workspace>('chat')
  const [themeChoice, setThemeChoice] = useWorkspaceTheme()

  return (
    <div className={styles.shell}>
      <NavigationRail workspace={workspace} onSelect={setWorkspace} />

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
