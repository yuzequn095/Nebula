import { ArrowUp } from 'lucide-react'
import type { Ref } from 'react'
import type { ChatClient, ChatModel } from '../../../../shared/chat'
import { ModelPicker } from './ModelPicker'
import styles from './Composer.module.css'

type Props = {
  inputRef?: Ref<HTMLTextAreaElement>
  draft: string
  onChange: (draft: string) => void
  isFollowUp: boolean
  client: ChatClient
  sessionId: string | null
  model: ChatModel | null
  onSelectModel: (model: ChatModel) => void
}

export function Composer({ inputRef, draft, onChange, isFollowUp, client, sessionId, model, onSelectModel }: Props) {
  return (
    <div className={styles.composer}>
      <textarea
        ref={inputRef}
        aria-label="Message draft"
        value={draft}
        onChange={(event) => onChange(event.target.value)}
        placeholder={isFollowUp ? 'Ask Noema a follow-up…' : 'Ask Noema anything…'}
      />
      <div className={styles.composerFooter}>
        <ModelPicker
          key={sessionId}
          client={client}
          disabled={!sessionId}
          model={model}
          onSelect={onSelectModel}
        />
        <button type="button" className={styles.send} disabled aria-label="Send message">
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
