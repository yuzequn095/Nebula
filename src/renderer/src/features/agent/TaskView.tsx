import { Check, CircleDot, PanelRight, Sparkles } from 'lucide-react'
import type { AgentTask } from './types'
import styles from './TaskView.module.css'

type Props = {
  task?: AgentTask
  hasTasks: boolean
  detailsOpen: boolean
  onToggleDetails: () => void
}

export function TaskView({ task, hasTasks, detailsOpen, onToggleDetails }: Props) {
  if (!task) {
    return (
      <div className={styles.emptyState}>
        <Sparkles size={23} strokeWidth={1.4} aria-hidden="true" />
        <h1>{hasTasks ? 'Choose a task to inspect' : 'No tasks yet'}</h1>
        <p>Task plans and progress will appear here.</p>
      </div>
    )
  }

  return (
    <article className={styles.taskCard}>
      <header>
        <div>
          <span className={styles.eyebrow}>{task.project}</span>
          <h1>{task.title}</h1>
        </div>
        {task.details && (
          <button
            type="button"
            className={styles.iconButton}
            aria-label={detailsOpen ? 'Close task details' : 'Open task details'}
            onClick={onToggleDetails}
          >
            <PanelRight size={18} aria-hidden="true" />
          </button>
        )}
      </header>
      <p className={styles.lead}>{task.summary}</p>
      <section className={styles.plan} aria-labelledby="plan-title">
        <h2 id="plan-title">Local plan</h2>
        <ul>
          {task.plan.map(({ label, done }) => {
            const Icon = done ? Check : CircleDot
            return <li key={label}><Icon size={16} aria-hidden="true" /> {label}</li>
          })}
        </ul>
      </section>
      <div className={styles.notice}>This is a preview. No task will run and no files will change.</div>
    </article>
  )
}
