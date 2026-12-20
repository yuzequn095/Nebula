import { Check, CircleDot, X } from 'lucide-react'
import type { AgentDetailsData } from './types'
import styles from './AgentDetails.module.css'

type Props = {
  details: AgentDetailsData
  onClose: () => void
}

export function AgentDetails({ details, onClose }: Props) {
  const complete = details.subtasks.filter(({ done }) => done).length

  return (
    <aside className={styles.detailPanel} aria-label="Task progress details">
      <header>
        <div><span className={styles.eyebrow}>Subtasks</span><h2>{details.title}</h2></div>
        <button type="button" className={styles.iconButton} aria-label="Close task details" onClick={onClose}>
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <p>{complete} of {details.subtasks.length} complete</p>
      <ol>
        {details.subtasks.map(({ name, description, done }) => {
          const Icon = done ? Check : CircleDot
          return (
            <li key={name}>
              <Icon size={16} aria-label={done ? 'Done' : 'Working'} role="img" />
              <span><strong>{name}</strong><small>{description}</small></span>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
