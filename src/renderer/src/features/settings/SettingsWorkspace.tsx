import { Check, FileText, Keyboard, Palette, Settings2, Shield, SlidersHorizontal } from 'lucide-react'
import type { ThemeChoice } from '../../../../shared/appearance'
import styles from './SettingsWorkspace.module.css'

type SettingsWorkspaceProps = {
  choice: ThemeChoice
  onChange: (choice: ThemeChoice) => void
}

const categories = [
  { label: 'General', icon: SlidersHorizontal },
  { label: 'Appearance', icon: Palette, active: true },
  { label: 'Files & tools', icon: FileText },
  { label: 'Permissions', icon: Shield },
  { label: 'Shortcuts', icon: Keyboard }
]

const choices: Array<{ id: ThemeChoice; label: string; description: string }> = [
  { id: 'system', label: 'System', description: 'Follow this device' },
  { id: 'light', label: 'Light', description: 'Linen workspace' },
  { id: 'dark', label: 'Dark', description: 'Warm charcoal' }
]

export function SettingsWorkspace({ choice, onChange }: SettingsWorkspaceProps) {
  return (
    <div className={styles.feature}>
      <aside className={styles.contextPanel} aria-label="Settings categories">
        <div className={styles.contextTitle}>
          <Settings2 size={17} aria-hidden="true" />
          <strong>Settings</strong>
        </div>
        <div className={styles.categories}>
          {categories.map(({ label, icon: Icon, active }) => (
            <button
              type="button"
              key={label}
              className={active ? styles.active : ''}
              disabled={!active}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </aside>

      <main className={styles.mainPane}>
        <div className={styles.content}>
          <header>
            <span className={styles.eyebrow}>Workspace</span>
            <h1>Appearance</h1>
            <p>Choose how Nebula looks on this device.</p>
          </header>

          <section aria-labelledby="theme-heading">
            <div className={styles.sectionHeading}>
              <div><h2 id="theme-heading">Theme</h2><p>Color changes stay inside the workspace.</p></div>
            </div>
            <div className={styles.choiceGrid} role="radiogroup" aria-label="Workspace theme">
              {choices.map((item) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={choice === item.id}
                  className={choice === item.id ? styles.selected : ''}
                  key={item.id}
                  onClick={() => onChange(item.id)}
                >
                  <span className={`${styles.preview} ${styles[item.id]}`} aria-hidden="true">
                    <span /><span /><span />
                  </span>
                  <span className={styles.choiceLabel}>
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                  {choice === item.id && <Check className={styles.check} size={15} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </section>

          <section className={styles.iconSection} aria-labelledby="icon-heading">
            <div className={styles.sectionHeading}>
              <div><h2 id="icon-heading">App icon</h2><p>The running icon follows the operating system appearance.</p></div>
              <span className={styles.systemBadge}>System controlled</span>
            </div>
            <div className={styles.iconNote}>
              <Palette size={18} aria-hidden="true" />
              <p>Changing the workspace theme does not change the Dock or taskbar icon.</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
