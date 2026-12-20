import { ArrowUp } from 'lucide-react'
import styles from './Composer.module.css'

type Props = {
  draft: string
  onChange: (draft: string) => void
  isFollowUp: boolean
}

export function Composer({ draft, onChange, isFollowUp }: Props) {
  return (
    <div className={styles.composer}>
      <textarea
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
