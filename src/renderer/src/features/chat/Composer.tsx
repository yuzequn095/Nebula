import { ArrowUp } from 'lucide-react'
import type { Ref } from 'react'
import styles from './Composer.module.css'

type Props = {
  inputRef?: Ref<HTMLTextAreaElement>
  draft: string
  onChange: (draft: string) => void
  isFollowUp: boolean
}

export function Composer({ inputRef, draft, onChange, isFollowUp }: Props) {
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
        <span>Local preview · sending unavailable</span>
        <button type="button" disabled aria-label="Send message">
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
