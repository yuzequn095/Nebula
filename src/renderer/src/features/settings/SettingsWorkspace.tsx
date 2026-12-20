import type { ThemeChoice } from '../../../../shared/appearance'
import { AppIconInfo } from './AppIconInfo'
import { SettingsNavigation } from './SettingsNavigation'
import { ThemePicker } from './ThemePicker'
import styles from './SettingsWorkspace.module.css'

type SettingsWorkspaceProps = {
  choice: ThemeChoice
  onChange: (choice: ThemeChoice) => void
}

export function SettingsWorkspace({ choice, onChange }: SettingsWorkspaceProps) {
  return (
    <div className={styles.feature}>
      <SettingsNavigation />
      <main className={styles.mainPane}>
        <div className={styles.content}>
          <header>
            <span className={styles.eyebrow}>Workspace</span>
            <h1>Appearance</h1>
            <p>Choose how Nebula looks on this device.</p>
          </header>

          <ThemePicker choice={choice} onChange={onChange} />
          <AppIconInfo />
        </div>
      </main>
    </div>
  )
}
