export type AgentProject = { id: string; name: string; note: string }

export type AgentDetailsData = {
  title: string
  subtasks: readonly { name: string; description: string; done: boolean }[]
}

export type PlanStep = { label: string; done: boolean }

type TaskSummary = {
  id: string
  title: string
  project: string
  summary: string
  plan: readonly PlanStep[]
}

export type AgentTask = TaskSummary & (
  | { details: AgentDetailsData; status?: never }
  | { details?: never; status: string }
)
