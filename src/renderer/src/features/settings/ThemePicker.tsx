import { Check } from 'lucide-react'
import type { ThemeChoice } from '../../../../shared/appearance'
import styles from './ThemePicker.module.css'

type Props = {
  choice: ThemeChoice
  onChange: (choice: ThemeChoice) => void
}

const choices: Array<{ id: ThemeChoice; label: string; description: string }> = [
  { id: 'system', label: 'System', description: 'Follow this device' },
  { id: 'light', label: 'Light', description: 'Linen workspace' },
  { id: 'dark', label: 'Dark', description: 'Warm charcoal' }
]

export function ThemePicker({ choice, onChange }: Props) {
  return (
    <section className={styles.section} aria-labelledby="theme-heading">
      <div className={styles.sectionHeading}>
        <div><h2 id="theme-heading">Theme</h2><p>Color changes stay inside the workspace.</p></div>
      </div>
      <div className={styles.choiceGrid} role="radiogroup" aria-label="Workspace theme">
        {choices.map((item) => (
          <button
            type="button"
            role="radio"
            aria-checked={choice === item.id}
            className={choice === item.id ? styles.selected : ''}
            key={item.id}
            onClick={() => onChange(item.id)}
          >
            <span className={`${styles.preview} ${styles[item.id]}`} aria-hidden="true">
              <span /><span /><span />
            </span>
            <span className={styles.choiceLabel}>
              <strong>{item.label}</strong>
              <small>{item.description}</small>
            </span>
            {choice === item.id && <Check className={styles.check} size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </section>
  )
}
