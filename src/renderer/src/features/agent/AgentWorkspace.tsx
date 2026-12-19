import { useState } from 'react'
import { Check, CircleDot, Folder, PanelRight, Sparkles, X } from 'lucide-react'
import { projects, tasks } from './data'
import styles from './AgentWorkspace.module.css'

export function AgentWorkspace() {
  const [selectedProject, setSelectedProject] = useState('nebula')
  const [selectedTask, setSelectedTask] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const task = tasks.find((item) => item.id === selectedTask) ?? null
  const showDetails = Boolean(task?.hasDetails && detailsOpen)

  return (
    <div className={`${styles.feature} ${showDetails ? '' : styles.withoutDetails}`}>
      <aside className={styles.contextPanel} aria-label="Agent projects and tasks">
        <div className={styles.contextTitle}>
          <Sparkles size={17} aria-hidden="true" />
          <strong>Agent</strong>
        </div>
        <section>
          <h2>Projects</h2>
          <div className={styles.itemList}>
            {projects.map((project) => (
              <button
                type="button"
                key={project.id}
                className={selectedProject === project.id ? styles.selected : ''}
                aria-pressed={selectedProject === project.id}
                onClick={() => setSelectedProject(project.id)}
              >
                <Folder size={15} aria-hidden="true" />
                <span><strong>{project.name}</strong><small>{project.note}</small></span>
              </button>
            ))}
          </div>
        </section>
        <section className={styles.tasksSection}>
          <h2>Tasks</h2>
          <div className={styles.itemList}>
            {tasks.map((item) => (
              <button
                type="button"
                key={item.id}
                className={selectedTask === item.id ? styles.selected : ''}
                aria-pressed={selectedTask === item.id}
                onClick={() => {
                  setSelectedTask(item.id)
                  setDetailsOpen(false)
                }}
              >
                <CircleDot size={15} aria-hidden="true" />
                <span><strong>{item.title}</strong><small>{item.status}</small></span>
              </button>
            ))}
          </div>
        </section>
      </aside>

      <main className={styles.mainPane}>
        {task ? (
          <article className={styles.taskCard}>
            <header>
              <div>
                <span className={styles.eyebrow}>{task.project} · fixed sample</span>
                <h1>{task.title}</h1>
              </div>
              {task.hasDetails && (
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={detailsOpen ? 'Close task details' : 'Open task details'}
                  onClick={() => setDetailsOpen((open) => !open)}
                >
                  <PanelRight size={18} aria-hidden="true" />
                </button>
              )}
            </header>
            <p className={styles.lead}>{task.summary}</p>
            <section className={styles.plan} aria-labelledby="plan-title">
              <h2 id="plan-title">Local plan</h2>
              <ul>
                <li><Check size={16} aria-hidden="true" /> Load deterministic fixtures</li>
                <li><Check size={16} aria-hidden="true" /> Compare the shared metrics</li>
                <li><CircleDot size={16} aria-hidden="true" /> Review misses and record the next decision</li>
              </ul>
            </section>
            <div className={styles.notice}>This is a preview. No task will run and no files will change.</div>
          </article>
        ) : (
          <div className={styles.emptyState}>
            <Sparkles size={23} strokeWidth={1.4} aria-hidden="true" />
            <h1>Choose a task to inspect</h1>
            <p>Projects and tasks use deterministic local data while execution is unavailable.</p>
          </div>
        )}
      </main>

      {showDetails && (
        <aside className={styles.detailPanel} aria-label="Task progress details">
          <header>
            <div><span className={styles.eyebrow}>Subtasks</span><h2>Evaluation pass</h2></div>
            <button type="button" className={styles.iconButton} aria-label="Close task details" onClick={() => setDetailsOpen(false)}>
              <X size={17} aria-hidden="true" />
            </button>
          </header>
          <p>2 of 3 complete</p>
          <ol>
            <li><Check size={16} /><span><strong>Evaluator</strong><small>40 queries scored</small></span></li>
            <li><Check size={16} /><span><strong>Profiler</strong><small>Median latency checked</small></span></li>
            <li><CircleDot size={16} /><span><strong>Reviewer</strong><small>Five misses remain</small></span></li>
          </ol>
        </aside>
      )}
    </div>
  )
}
