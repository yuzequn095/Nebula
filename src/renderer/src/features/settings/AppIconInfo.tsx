import { Palette } from 'lucide-react'
import styles from './AppIconInfo.module.css'

export function AppIconInfo() {
  return (
    <section className={styles.section} aria-labelledby="icon-heading">
      <div className={styles.sectionHeading}>
        <div><h2 id="icon-heading">App icon</h2><p>The running icon follows the operating system appearance.</p></div>
        <span className={styles.systemBadge}>System controlled</span>
      </div>
      <div className={styles.iconNote}>
        <Palette size={18} aria-hidden="true" />
        <p>Changing the workspace theme does not change the Dock or taskbar icon.</p>
      </div>
    </section>
  )
}
