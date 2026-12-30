import { useEffect, useId, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { ChatIcon } from './ChatIcon'
import styles from './NewConversationMenu.module.css'

export function NewConversationMenu({ onNew }: { onNew: () => void }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const mac = navigator.platform.startsWith('Mac')

  useEffect(() => {
    function openMenu(event: KeyboardEvent) {
      const shortcut = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (!shortcut || event.key.toLowerCase() !== 'n' || event.altKey || event.shiftKey ||
          event.defaultPrevented || event.isComposing || trigger.current?.closest('[hidden]')) return
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', openMenu)
    return () => window.removeEventListener('keydown', openMenu)
  }, [mac])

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
        aria-keyshortcuts={mac ? 'Meta+N' : 'Control+N'}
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
        <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>New</span>
        <kbd aria-hidden="true">{mac ? '⌘N' : 'Ctrl N'}</kbd>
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
            <ChatIcon size={16} aria-hidden="true" />
            Chat
          </button>
        </div>
      )}
    </div>
  )
}
