export type ChatSession = {
  id: string
  title: string
  preview: string
  time: string
  tone: 'neutral' | 'active' | 'waiting' | 'done'
  hasDetails?: boolean
  messages: Array<{ author: 'You' | 'Noema'; body: string }>
}

export const chatGroups: Array<{ label: string; sessions: ChatSession[] }> = [
  {
    label: 'Today',
    sessions: [
      {
        id: 'retrieval',
        title: 'Retrieval baseline',
        preview: '35 of 40 queries matched',
        time: 'now',
        tone: 'active',
        hasDetails: true,
        messages: [
          { author: 'You', body: '这三组实验，下一轮用哪种检索方法作为基线？' },
          {
            author: 'Noema',
            body: 'Hybrid retrieval found 35 of 40 relevant notes in the first five results. Review the five misses before adjusting ranking.'
          }
        ]
      },
      {
        id: 'prompts',
        title: 'Compare prompts for a bilingual research brief',
        preview: 'Six variants ready to review',
        time: '18m',
        tone: 'waiting',
        messages: [
          { author: 'You', body: 'Compare the concise and explanatory prompt variants.' },
          { author: 'Noema', body: 'The concise version is easier to scan; the explanatory version handles mixed-language context more reliably.' }
        ]
      },
      {
        id: 'memory',
        title: '上下文与长期记忆',
        preview: '哪些决定值得长期保留？',
        time: '42m',
        tone: 'neutral',
        messages: [
          { author: 'You', body: '哪些决定值得长期保留？' },
          { author: 'Noema', body: 'Keep decisions that change future work: architecture, visual rules, data contracts, and unresolved constraints.' }
        ]
      }
    ]
  },
  {
    label: 'Yesterday',
    sessions: [
      {
        id: 'notes',
        title: 'Clean up field notes',
        preview: 'Grouped into four themes',
        time: '1d',
        tone: 'done',
        messages: [
          { author: 'You', body: 'Group the notes without losing the original wording.' },
          { author: 'Noema', body: 'The notes are grouped by observation, decision, open question, and follow-up.' }
        ]
      }
    ]
  }
]

export const quickPrompts = [
  'Summarize a paper',
  'Compare experiment results',
  'Review recent changes',
  'Draft a project note'
]
