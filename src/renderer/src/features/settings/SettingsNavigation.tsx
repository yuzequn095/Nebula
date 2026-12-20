import { FileText, Keyboard, Palette, Settings2, Shield, SlidersHorizontal } from 'lucide-react'
import styles from './SettingsNavigation.module.css'

const categories = [
  { label: 'General', icon: SlidersHorizontal },
  { label: 'Appearance', icon: Palette, active: true },
  { label: 'Files & tools', icon: FileText },
  { label: 'Permissions', icon: Shield },
  { label: 'Shortcuts', icon: Keyboard }
]

export function SettingsNavigation() {
  return (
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
  )
}
