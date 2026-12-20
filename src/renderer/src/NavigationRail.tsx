import { Bot, MessageCircle, Settings } from 'lucide-react'
import styles from './NavigationRail.module.css'

export type Workspace = 'chat' | 'agent' | 'settings'

const navigation: Array<{
  id: Exclude<Workspace, 'settings'>
  label: string
  icon: typeof MessageCircle
}> = [
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'agent', label: 'Agent', icon: Bot }
]

type Props = {
  workspace: Workspace
  onSelect: (workspace: Workspace) => void
}

export function NavigationRail({ workspace, onSelect }: Props) {
  return (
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
          onClick={() => onSelect(id)}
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
        onClick={() => onSelect('settings')}
      >
        <Settings size={19} strokeWidth={1.7} aria-hidden="true" />
        <span>Settings</span>
      </button>
    </nav>
  )
}
