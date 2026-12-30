import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { WorkspaceContext, WorkspaceLayout } from '../../layouts/WorkspaceLayout'
import { AgentDetails } from './AgentDetails'
import { ProjectList } from './ProjectList'
import { TaskList } from './TaskList'
import { TaskView } from './TaskView'
import type { AgentProject, AgentTask } from './types'
import styles from './AgentWorkspace.module.css'

type Props = {
  projects?: readonly AgentProject[]
  tasks?: readonly AgentTask[]
}

export function AgentWorkspace({ projects = [], tasks = [] }: Props) {
  const [selectedProject, setSelectedProject] = useState<string | null>(null)
  const [selectedTask, setSelectedTask] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const task = tasks.find(({ id }) => id === selectedTask)

  function selectTask(id: string) {
    setSelectedTask(id)
    setDetailsOpen(false)
  }

  return (
    <WorkspaceLayout
      context={(
        <WorkspaceContext className={styles.contextPanel} label="Agent projects and tasks">
          <div className={styles.contextTitle}>
            <Sparkles size={17} aria-hidden="true" />
            <strong>Agent</strong>
          </div>
          {projects.length > 0 && (
            <ProjectList projects={projects} selectedId={selectedProject} onSelect={setSelectedProject} />
          )}
          {tasks.length > 0 && (
            <TaskList tasks={tasks} selectedId={selectedTask} onSelect={selectTask} />
          )}
        </WorkspaceContext>
      )}
      details={task?.details && detailsOpen
        ? <AgentDetails details={task.details} onClose={() => setDetailsOpen(false)} />
        : undefined}
    >
      <main className={styles.mainPane}>
        <TaskView
          task={task}
          hasTasks={tasks.length > 0}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((open) => !open)}
        />
      </main>
    </WorkspaceLayout>
  )
}
