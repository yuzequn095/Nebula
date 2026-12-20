import { CircleDot } from 'lucide-react'
import type { AgentTask } from './types'
import styles from './AgentList.module.css'
import taskStyles from './TaskList.module.css'

type Props = {
  tasks: readonly AgentTask[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function TaskList({ tasks, selectedId, onSelect }: Props) {
  return (
    <section className={`${styles.section} ${taskStyles.tasksSection}`}>
      <h2>Tasks</h2>
      <div className={styles.itemList}>
        {tasks.map((item) => (
          <button
            type="button"
            key={item.id}
            className={selectedId === item.id ? styles.selected : ''}
            aria-pressed={selectedId === item.id}
            onClick={() => onSelect(item.id)}
          >
            <CircleDot size={15} aria-hidden="true" />
            <span><strong>{item.title}</strong><small>{taskStatus(item)}</small></span>
          </button>
        ))}
      </div>
    </section>
  )
}

function taskStatus(task: AgentTask) {
  if (!task.details) return task.status
  const { subtasks } = task.details
  const complete = subtasks.filter(({ done }) => done).length
  return `${complete} of ${subtasks.length} subtasks complete`
}
