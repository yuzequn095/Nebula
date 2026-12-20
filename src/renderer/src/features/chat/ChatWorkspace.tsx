import { useState } from 'react'
import { WorkspaceLayout } from '../../layouts/WorkspaceLayout'
import { ChatDetails } from './ChatDetails'
import { Composer } from './Composer'
import { Conversation } from './Conversation'
import { SessionList } from './SessionList'
import { Welcome } from './Welcome'
import { chatGroups, quickPrompts } from './data'
import styles from './ChatWorkspace.module.css'

export function ChatWorkspace() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [detailsOpen, setDetailsOpen] = useState(false)
  const selected = chatGroups.flatMap(({ sessions }) => sessions).find(({ id }) => id === selectedId)

  function selectSession(id: string | null) {
    setSelectedId(id)
    setDetailsOpen(false)
  }

  return (
    <WorkspaceLayout
      context={<SessionList groups={chatGroups} selectedId={selectedId} onSelect={selectSession} onNew={() => selectSession(null)} />}
      details={selected?.details && detailsOpen
        ? <ChatDetails details={selected.details} onClose={() => setDetailsOpen(false)} />
        : undefined}
    >
      <main className={styles.mainPane}>
        {selected ? (
          <Conversation session={selected} detailsOpen={detailsOpen} onToggleDetails={() => setDetailsOpen((open) => !open)} />
        ) : (
          <Welcome prompts={quickPrompts} onChoosePrompt={setDraft} />
        )}
        <Composer draft={draft} onChange={setDraft} isFollowUp={Boolean(selected)} />
      </main>
    </WorkspaceLayout>
  )
}
