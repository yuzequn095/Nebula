import type { ReactNode } from 'react'
import styles from './WorkspaceLayout.module.css'

type Props = {
  context: ReactNode
  details?: ReactNode
  children: ReactNode
}

export function WorkspaceContext({ children, className, label }: {
  children: ReactNode
  className: string
  label: string
}) {
  return <aside className={`${styles.context} ${className}`} aria-label={label}>{children}</aside>
}

export function WorkspaceLayout({ context, details, children }: Props) {
  return (
    <div className={details ? `${styles.layout} ${styles.withDetails}` : styles.layout}>
      {context}
      {children}
      {details && <div className={styles.details}>{details}</div>}
    </div>
  )
}
