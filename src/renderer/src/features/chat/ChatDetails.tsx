import { CircleDot, X } from 'lucide-react'
import type { ChatDetailsData } from './types'
import styles from './ChatDetails.module.css'

type Props = {
  details: ChatDetailsData
  onClose: () => void
}

export function ChatDetails({ details, onClose }: Props) {
  const total = details.subtasks.length
  const complete = details.subtasks.filter(({ status }) => status === 'done').length

  return (
    <aside className={styles.detailPanel} aria-label="Subtask details">
      <div className={styles.detailHeader}>
        <div>
          <span className={styles.eyebrow}>{details.category}</span>
          <h2>{details.title}</h2>
        </div>
        <button type="button" className={styles.iconButton} aria-label="Close details" onClick={onClose}>
          <X size={17} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.progressLabel}>{complete} of {total} complete</p>
      {total > 0 && (
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="Subtask progress"
          aria-valuenow={complete}
          aria-valuemax={total}
          aria-valuetext={`${complete} of ${total} subtasks complete`}
        >
          {details.subtasks.map(({ name, status }) => (
            <span className={status === 'done' ? styles.complete : undefined} key={name} />
          ))}
        </div>
      )}
      <ol className={styles.subtasks}>
        {details.subtasks.map(({ name, description, status }) => (
          <li key={name}>
            <CircleDot size={16} aria-hidden="true" />
            <div><strong>{name}</strong><span>{description}</span></div>
            <small>{status === 'done' ? 'Done' : 'Working'}</small>
          </li>
        ))}
      </ol>
    </aside>
  )
}
