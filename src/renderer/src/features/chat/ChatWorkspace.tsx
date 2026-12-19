import { useMemo, useState } from 'react'
import { ArrowUp, ChevronRight, CircleDot, PanelRight, Plus, X } from 'lucide-react'
import { chatGroups, quickPrompts } from './data'
import styles from './ChatWorkspace.module.css'

export function ChatWorkspace() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [detailsOpen, setDetailsOpen] = useState(false)
  const sessions = useMemo(() => chatGroups.flatMap((group) => group.sessions), [])
  const selected = sessions.find((session) => session.id === selectedId) ?? null
  const showDetails = Boolean(selected?.hasDetails && detailsOpen)

  const selectSession = (id: string) => {
    setSelectedId(id)
    setDetailsOpen(false)
  }

  const startNew = () => {
    setSelectedId(null)
    setDetailsOpen(false)
  }

  return (
    <div className={`${styles.feature} ${showDetails ? '' : styles.withoutDetails}`}>
      <aside className={styles.contextPanel} aria-label="Chat sessions">
        <button className={styles.newButton} type="button" onClick={startNew}>
          <Plus size={16} aria-hidden="true" />
          <span>New conversation</span>
        </button>

        <div className={styles.sessionScroll}>
          {chatGroups.map((group) => (
            <section key={group.label} aria-labelledby={`chat-${group.label}`}>
              <h2 id={`chat-${group.label}`}>{group.label}</h2>
              <div className={styles.sessionList}>
                {group.sessions.map((session) => (
                  <button
                    type="button"
                    key={session.id}
                    className={`${styles.session} ${selectedId === session.id ? styles.selected : ''}`}
                    aria-pressed={selectedId === session.id}
                    onClick={() => selectSession(session.id)}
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
      </aside>

      <main className={styles.mainPane}>
        {selected ? (
          <div className={styles.conversation}>
            <header className={styles.conversationHeader}>
              <div>
                <span className={styles.eyebrow}>Chat · local sample</span>
                <h1>{selected.title}</h1>
              </div>
              {selected.hasDetails && (
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={detailsOpen ? 'Close details' : 'Open details'}
                  onClick={() => setDetailsOpen((open) => !open)}
                >
                  <PanelRight size={18} aria-hidden="true" />
                </button>
              )}
            </header>
            <div className={styles.messages}>
              {selected.messages.map((message, index) => (
                <article className={message.author === 'You' ? styles.userMessage : styles.assistantMessage} key={`${message.author}-${index}`}>
                  <span>{message.author}</span>
                  <p>{message.body}</p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.welcome}>
            <div className={styles.titleLine} aria-hidden="true">
              <CircleDot size={20} strokeWidth={1.4} />
              <span />
            </div>
            <h1>Ask a model anything</h1>
            <p>Explore ideas with local sample conversations. No service is connected yet.</p>
            <div className={styles.quickGrid} aria-label="Draft starters">
              {quickPrompts.map((prompt) => (
                <button type="button" key={prompt} onClick={() => setDraft(prompt)}>
                  <span>{prompt}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.composer}>
          <textarea
            aria-label="Message draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={selected ? 'Ask Noema a follow-up…' : 'Ask Noema anything…'}
          />
          <div className={styles.composerFooter}>
            <span>Local preview · sending unavailable</span>
            <button type="button" disabled aria-label="Send message">
              <ArrowUp size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>

      {showDetails && (
        <aside className={styles.detailPanel} aria-label="Subtask details">
          <div className={styles.detailHeader}>
            <div>
              <span className={styles.eyebrow}>Experiment</span>
              <h2>Retrieval baseline</h2>
            </div>
            <button type="button" className={styles.iconButton} aria-label="Close details" onClick={() => setDetailsOpen(false)}>
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p className={styles.progressLabel}>2 of 3 complete</p>
          <div className={styles.progress} aria-label="Two of three subtasks complete">
            <span className={styles.complete} />
            <span className={styles.complete} />
            <span />
          </div>
          <ol className={styles.subtasks}>
            <li>
              <CircleDot size={16} />
              <div><strong>Evaluator</strong><span>Scored 40 queries</span></div>
              <small>Done</small>
            </li>
            <li>
              <CircleDot size={16} />
              <div><strong>Profiler</strong><span>Checked median latency</span></div>
              <small>Done</small>
            </li>
            <li>
              <CircleDot size={16} />
              <div><strong>Reviewer</strong><span>Inspecting the five misses</span></div>
              <small>Working</small>
            </li>
          </ol>
        </aside>
      )}
    </div>
  )
}
