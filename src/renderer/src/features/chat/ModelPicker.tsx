import { useId, useRef, useState } from 'react'
import { Box, Check, ChevronRight, ChevronUp } from 'lucide-react'
import type { ChatClient, ChatError, ChatModel } from '../../../../shared/chat'
import { errorMessage } from './errors'
import styles from './ModelPicker.module.css'

type Props = {
  client: ChatClient
  disabled: boolean
  model: ChatModel | null
  onSelect: (model: ChatModel) => void
}

export function ModelPicker({ client, disabled, model, onSelect }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const family = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ChatError>()
  const [option, setOption] = useState<ChatModel>()

  async function load() {
    if (loading || option) return
    trigger.current?.focus()
    setLoading(true)
    setError(undefined)
    try {
      const result = await client.listModels()
      if (!result.ok) setError(result.error)
      else if (result.value.length !== 1) setError('binding')
      else setOption(result.value[0])
    } catch {
      setError('bridge')
    } finally {
      setLoading(false)
    }
  }

  function close() {
    setExpanded(false)
    setOpen(false)
  }

  function show() {
    setOpen(true)
    void load()
  }

  return (
    <div
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          close()
          trigger.current?.focus()
        } else if (event.key === 'ArrowLeft' && expanded) {
          event.preventDefault()
          setExpanded(false)
          family.current?.focus()
        }
      }}
    >
      <button
        type="button"
        className={styles.trigger}
        ref={trigger}
        disabled={disabled}
        title={disabled && !model ? 'Create a chat to select a model' : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={open ? close : show}
        onKeyDown={event => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            show()
          }
        }}
      >
        <Box size={15} aria-hidden="true" />
        {model?.name ?? 'Select model'}
        <ChevronUp size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.popup} id={menuId}>
          {loading && <div className={styles.notice} role="status">Loading models…</div>}
          {error && (
            <div className={styles.notice}>
              <span role="alert">{errorMessage[error]}</span>
              <button type="button" autoFocus onClick={load}>Retry</button>
            </div>
          )}
          {option && (
            <div role="menu" aria-label="Model family" className={styles.menu}>
              <button
                ref={family}
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={expanded}
                autoFocus
                onClick={() => setExpanded(!expanded)}
                onKeyDown={event => {
                  if (event.key === 'ArrowRight') {
                    event.preventDefault()
                    setExpanded(true)
                  }
                }}
              >
                {option.family}
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          )}
          {option && expanded && (
            <div role="menu" aria-label={option.family} className={styles.menu}>
              <button
                type="button"
                role="menuitem"
                autoFocus
                onClick={() => {
                  close()
                  onSelect(option)
                }}
              >
                {option.name}
                {option.id === model?.id && <Check size={15} aria-hidden="true" />}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
