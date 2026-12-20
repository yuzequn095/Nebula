import { PanelRight } from 'lucide-react'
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
          <span className={styles.eyebrow}>Chat · local sample</span>
          <h1>{session.title}</h1>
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
        {session.messages.map((message, index) => (
          <article className={message.author === 'You' ? styles.userMessage : styles.assistantMessage} key={`${message.author}-${index}`}>
            <span>{message.author}</span>
            <p>{message.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
