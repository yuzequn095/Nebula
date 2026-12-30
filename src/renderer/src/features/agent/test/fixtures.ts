import type { AgentProject, AgentTask, PlanStep } from '../types'

export const projects: readonly AgentProject[] = [
  { id: 'nebula', name: 'Nebula', note: 'Desktop foundation' },
  { id: 'memory', name: 'Memory lab', note: 'Retrieval experiments' },
  { id: 'aurum', name: 'Aurum', note: 'Research notes' }
]

const localPlan: readonly PlanStep[] = [
  { label: 'Load deterministic fixtures', done: true },
  { label: 'Compare the shared metrics', done: true },
  { label: 'Review misses and record the next decision', done: false }
]

export const tasks: readonly AgentTask[] = [
  {
    id: 'evaluate',
    title: 'Evaluate retrieval baseline',
    project: 'Memory lab',
    summary: 'Compare keyword, vector, and hybrid retrieval over the same fixed set of forty queries.',
    plan: localPlan,
    details: {
      title: 'Evaluation pass',
      subtasks: [
        { name: 'Evaluator', description: '40 queries scored', done: true },
        { name: 'Profiler', description: 'Median latency checked', done: true },
        { name: 'Reviewer', description: 'Five misses remain', done: false }
      ]
    }
  },
  {
    id: 'desktop',
    title: 'Review the desktop shell at compact width',
    project: 'Nebula',
    status: 'Ready for review',
    summary: 'Check the feature rail, contextual list, composer, and long bilingual titles at a narrow desktop size.',
    plan: localPlan
  },
  {
    id: 'sources',
    title: 'Check references in the research brief',
    project: 'Aurum',
    status: 'Waiting',
    summary: 'Confirm every claim points to a maintained source before the next writing pass.',
    plan: localPlan
  }
]
