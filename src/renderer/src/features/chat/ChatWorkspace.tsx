import { WorkspaceLayout } from '../../layouts/WorkspaceLayout'
import type { ChatClient } from '../../../../shared/chat'
import { desktopChat } from './client'
import { ChatDetails } from './ChatDetails'
import { Composer } from './Composer'
import { Conversation } from './Conversation'
import { SessionList } from './SessionList'
import { Welcome } from './Welcome'
import { quickPrompts } from './data'
import { useChatSessions } from './useChatSessions'
import type { ChatSession } from './types'
import styles from './ChatWorkspace.module.css'

type Props = { sessions?: readonly ChatSession[]; client?: ChatClient }

export function ChatWorkspace({ sessions = [], client = desktopChat }: Props) {
  const chat = useChatSessions(sessions, client)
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
          <Conversation
            session={selected}
            detailsOpen={detailsOpen}
            onToggleDetails={() => chat.setDetails(!detailsOpen)}
            onRetry={chat.send}
            busy={chat.busy}
          />
        ) : (
          <Welcome prompts={quickPrompts} onChoosePrompt={chat.choosePrompt} hasSession={Boolean(selected)} />
        )}
        <Composer
          inputRef={chat.input}
          draft={chat.draft}
          onChange={chat.changeDraft}
          isFollowUp={hasMessages}
          client={client}
          sessionId={chat.selectedId}
          selection={selected?.selection ?? null}
          onPickingChange={chat.setPicking}
          onSelectModel={chat.chooseModel}
          onRefreshModels={chat.refreshModels}
          needsSelection={selected?.error === 'binding'}
          busy={chat.busy}
          waiting={Boolean(selected?.requestId)}
          onSend={chat.send}
        />
      </main>
    </WorkspaceLayout>
  )
}
