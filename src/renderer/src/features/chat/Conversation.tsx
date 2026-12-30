import { PanelRight } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { errorMessage } from './errors'
import { sessionTitle } from './sessions'
import type { ChatSession } from './types'
import styles from './Conversation.module.css'

type Props = {
  session: ChatSession
  detailsOpen: boolean
  onToggleDetails: () => void
  onRetry: () => void
  busy: boolean
}

export function Conversation({ session, detailsOpen, onToggleDetails, onRetry, busy }: Props) {
  const messages = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = messages.current!
    const showLatest = () => { list.scrollTop = list.scrollHeight }
    showLatest()
    // A reply can arrive while another workspace has hidden this panel.
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(showLatest)
    observer.observe(list)
    return () => observer.disconnect()
  }, [session.id, session.messages, session.error])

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
      <div className={styles.messages} ref={messages} role="log" aria-label="Messages">
        {session.messages.map(message => (
          <article className={message.role === 'user' ? styles.userMessage : styles.assistantMessage} key={message.id}>
            <span>{message.role === 'user' ? 'You' : message.modelName}</span>
            <p>{message.content}</p>
            {message.role === 'assistant' && message.truncated && (
              <small>Response truncated at the model’s output limit.</small>
            )}
          </article>
        ))}
        {session.requestId && <div role="status" className={styles.status}>Waiting for {session.model?.name}…</div>}
        {session.error && (
          <div role="alert" className={styles.error}>
            {errorMessage[session.error]}
            <button
              type="button"
              disabled={busy || !session.draft.trim()}
              onClick={event => { if (event.detail < 2) onRetry() }}
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
