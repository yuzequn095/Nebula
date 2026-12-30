import { useRef } from 'react'
import { NewConversationMenu } from './NewConversationMenu'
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
  const list = useRef<HTMLDivElement>(null)
  return (
    <WorkspaceContext className={styles.contextPanel} label="Chat sessions">
      <NewConversationMenu onNew={() => {
        if (list.current) list.current.scrollTop = 0
        onNew()
      }} />

      <div className={styles.sessionScroll} ref={list}>
        {groups.map((group) => (
          <section key={group.label} aria-labelledby={`chat-${group.label}`}>
            <h2 id={`chat-${group.label}`}>{group.label}</h2>
            <div className={styles.sessionList}>
              {group.sessions.map((session) => (
                <button
                  type="button"
                  key={session.id}
                  title={session.title}
                  aria-label={session.title}
                  className={`${styles.session} ${selectedId === session.id ? styles.selected : ''}`}
                  aria-pressed={selectedId === session.id}
                  onClick={() => onSelect(session.id)}
                >
                  <span className={`${styles.dot} ${styles[session.tone]}`} aria-hidden="true" />
                  <span className={styles.sessionCopy}>
                    <strong>{session.title}</strong>
                    {session.preview && <small>{session.preview}</small>}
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
