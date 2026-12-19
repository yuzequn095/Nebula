export type AgentTask = {
  id: string
  title: string
  project: string
  status: string
  summary: string
  hasDetails?: boolean
}

export const projects = [
  { id: 'nebula', name: 'Nebula', note: 'Desktop foundation' },
  { id: 'memory', name: 'Memory lab', note: 'Retrieval experiments' },
  { id: 'aurum', name: 'Aurum', note: 'Research notes' }
]

export const tasks: AgentTask[] = [
  {
    id: 'evaluate',
    title: 'Evaluate retrieval baseline',
    project: 'Memory lab',
    status: '2 of 3 subtasks complete',
    summary: 'Compare keyword, vector, and hybrid retrieval over the same fixed set of forty queries.',
    hasDetails: true
  },
  {
    id: 'desktop',
    title: 'Review the desktop shell at compact width',
    project: 'Nebula',
    status: 'Ready for review',
    summary: 'Check the feature rail, contextual list, composer, and long bilingual titles at a narrow desktop size.'
  },
  {
    id: 'sources',
    title: 'Check references in the research brief',
    project: 'Aurum',
    status: 'Waiting',
    summary: 'Confirm every claim points to a maintained source before the next writing pass.'
  }
]
