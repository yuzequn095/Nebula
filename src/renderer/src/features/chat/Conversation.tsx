import { PanelRight } from 'lucide-react'
import { sessionTitle } from './sessions'
import type { ChatSession } from './types'
import styles from './Conversation.module.css'

type Props = {
  session: ChatSession
  detailsOpen: boolean
  onToggleDetails: () => void
}

export function Conversation({ session, detailsOpen, onToggleDetails }: Props) {
  return (
    <div className={styles.conversation}>
      <header className={styles.conversationHeader}>
        <div>
          <span className={styles.eyebrow}>Chat</span>
          <h1>{sessionTitle(session)}</h1>
        </div>
        {session.details && (
          <button
            type="button"
            className={styles.iconButton}
            aria-label={detailsOpen ? 'Close details' : 'Open details'}
            onClick={onToggleDetails}
          >
            <PanelRight size={18} aria-hidden="true" />
          </button>
        )}
      </header>
      <div className={styles.messages}>
        {session.messages.map(message => (
          <article className={message.role === 'user' ? styles.userMessage : styles.assistantMessage} key={message.id}>
            <span>{message.role === 'user' ? 'You' : message.modelName}</span>
            <p>{message.content}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
