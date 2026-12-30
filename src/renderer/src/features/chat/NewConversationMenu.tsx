import { useId, useRef, useState } from 'react'
import { MessageSquare, Plus } from 'lucide-react'
import styles from './NewConversationMenu.module.css'

export function NewConversationMenu({ onNew }: { onNew: () => void }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  return (
    <div
      className={styles.anchor}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (open && (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey))) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <button
        ref={trigger}
        className={styles.newButton}
        type="button"
        aria-label="New conversation"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <Plus size={16} aria-hidden="true" />
        <span>New conversation</span>
      </button>
      {open && (
        <div id={menuId} className={styles.menu} role="menu" aria-label="New conversation">
          <button
            type="button"
            role="menuitem"
            autoFocus
            tabIndex={-1}
            onClick={() => {
              setOpen(false)
              onNew()
            }}
          >
            <MessageSquare size={15} aria-hidden="true" />
            Chat
          </button>
        </div>
      )}
    </div>
  )
}
