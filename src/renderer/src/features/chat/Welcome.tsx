import { ChevronRight, CircleDot } from 'lucide-react'
import styles from './Welcome.module.css'

type Props = {
  hasSession: boolean
  prompts: readonly string[]
  onChoosePrompt: (prompt: string) => void
}

export function Welcome({ prompts, onChoosePrompt, hasSession }: Props) {
  return (
    <div className={styles.welcome}>
      <div className={styles.titleLine} aria-hidden="true">
        <CircleDot size={20} strokeWidth={1.4} />
        <span />
      </div>
      <h1>Ask a model anything</h1>
      <p>{hasSession
        ? 'Type a message or choose a prompt to get started.'
        : 'Start a new conversation or choose a prompt to draft a message.'}</p>
      <div className={styles.quickGrid} aria-label="Draft starters">
        {prompts.map((prompt) => (
          <button type="button" key={prompt} onClick={() => onChoosePrompt(prompt)}>
            <span>{prompt}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}
