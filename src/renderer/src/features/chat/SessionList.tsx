import { Plus } from 'lucide-react'
import { WorkspaceContext } from '../../layouts/WorkspaceLayout'
import type { ChatGroup } from './types'
import styles from './SessionList.module.css'

type Props = {
  groups: readonly ChatGroup[]
  selectedId: string | null
  onSelect: (id: string) => void
  onNew: () => void
}

export function SessionList({ groups, selectedId, onSelect, onNew }: Props) {
  return (
    <WorkspaceContext className={styles.contextPanel} label="Chat sessions">
      <button className={styles.newButton} type="button" onClick={onNew}>
        <Plus size={16} aria-hidden="true" />
        <span>New conversation</span>
      </button>

      <div className={styles.sessionScroll}>
        {groups.map((group) => (
          <section key={group.label} aria-labelledby={`chat-${group.label}`}>
            <h2 id={`chat-${group.label}`}>{group.label}</h2>
            <div className={styles.sessionList}>
              {group.sessions.map((session) => (
                <button
                  type="button"
                  key={session.id}
                  className={`${styles.session} ${selectedId === session.id ? styles.selected : ''}`}
                  aria-pressed={selectedId === session.id}
                  onClick={() => onSelect(session.id)}
                >
                  <span className={`${styles.dot} ${styles[session.tone]}`} aria-hidden="true" />
                  <span className={styles.sessionCopy}>
                    <strong>{session.title}</strong>
                    <small>{session.preview}</small>
                  </span>
                  <time>{session.time}</time>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </WorkspaceContext>
  )
}
