import { Folder } from 'lucide-react'
import type { AgentProject } from './types'
import styles from './AgentList.module.css'

type Props = {
  projects: readonly AgentProject[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ProjectList({ projects, selectedId, onSelect }: Props) {
  return (
    <section className={styles.section}>
      <h2>Projects</h2>
      <div className={styles.itemList}>
        {projects.map((project) => (
          <button
            type="button"
            key={project.id}
            className={selectedId === project.id ? styles.selected : ''}
            aria-pressed={selectedId === project.id}
            onClick={() => onSelect(project.id)}
          >
            <Folder size={15} aria-hidden="true" />
            <span><strong>{project.name}</strong><small>{project.note}</small></span>
          </button>
        ))}
      </div>
    </section>
  )
}
