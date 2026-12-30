import { WorkspaceLayout } from '../../layouts/WorkspaceLayout'
import { ChatDetails } from './ChatDetails'
import { Composer } from './Composer'
import { Conversation } from './Conversation'
import { SessionList } from './SessionList'
import { Welcome } from './Welcome'
import { quickPrompts } from './data'
import { useChatSessions } from './useChatSessions'
import type { ChatSession } from './types'
import styles from './ChatWorkspace.module.css'

export function ChatWorkspace({ sessions = [] }: { sessions?: readonly ChatSession[] }) {
  const chat = useChatSessions(sessions)
  const { selected, detailsOpen } = chat
  const hasMessages = Boolean(selected?.messages.length)

  return (
    <WorkspaceLayout
      context={<SessionList groups={chat.groups} selectedId={chat.selectedId} onSelect={chat.select} onNew={chat.create} />}
      details={selected?.details && detailsOpen
        ? <ChatDetails details={selected.details} onClose={() => chat.setDetails(false)} />
        : undefined}
    >
      <main className={styles.mainPane}>
        {selected && hasMessages ? (
          <Conversation session={selected} detailsOpen={detailsOpen} onToggleDetails={() => chat.setDetails(!detailsOpen)} />
        ) : (
          <Welcome prompts={quickPrompts} onChoosePrompt={chat.choosePrompt} />
        )}
        <Composer inputRef={chat.input} draft={chat.draft} onChange={chat.changeDraft} isFollowUp={hasMessages} />
      </main>
    </WorkspaceLayout>
  )
}
