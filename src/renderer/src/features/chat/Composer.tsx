import { ArrowUp } from 'lucide-react'
import { useRef, type Ref } from 'react'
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
  waiting: boolean
  busy: boolean
  onSend: () => void
}

export function Composer({
  inputRef, draft, onChange, isFollowUp, client, sessionId, model, onSelectModel, waiting, busy, onSend
}: Props) {
  const composing = useRef(false)
  const lastSubmit = useRef<{ sessionId: string; time: number } | null>(null)
  const canSend = Boolean(sessionId && model && draft.trim() && !busy)

  function submit() {
    if (!sessionId || !canSend) return
    // An immediate failure can restore the same draft before a second Enter or click.
    const now = performance.now()
    if (lastSubmit.current?.sessionId === sessionId && now - lastSubmit.current.time < 400) return
    lastSubmit.current = { sessionId, time: now }
    onSend()
  }

  return (
    <div className={`${styles.composer} ${isFollowUp ? '' : styles.welcome}`}>
      <textarea
        ref={inputRef}
        aria-label="Message draft"
        spellCheck={false}
        value={draft}
        readOnly={waiting}
        onChange={event => {
          lastSubmit.current = null
          onChange(event.target.value)
        }}
        onCompositionStart={() => { composing.current = true }}
        onCompositionEnd={() => { composing.current = false }}
        onKeyDown={event => {
          if (event.key !== 'Enter' || event.shiftKey || composing.current ||
              event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
          event.preventDefault()
          if (!event.repeat) submit()
        }}
        placeholder={isFollowUp ? 'Ask a follow-up…' : 'Ask a question…'}
      />
      <div className={styles.composerFooter}>
        <ModelPicker
          key={sessionId}
          client={client}
          disabled={!sessionId || waiting}
          model={model}
          onSelect={onSelectModel}
        />
        <button
          type="button"
          className={styles.send}
          disabled={!canSend}
          aria-label="Send message"
          title={busy ? 'Waiting for the local model' : 'Send message (Enter)'}
          onClick={event => { if (event.detail < 2) submit() }}
        >
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
