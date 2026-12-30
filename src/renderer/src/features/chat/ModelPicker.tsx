import { useId, useRef, useState, type KeyboardEvent } from 'react'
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

function groupModels(models: ChatModel[]) {
  const groups = new Map<string, ChatModel[]>()
  for (const model of models) {
    const family = groups.get(model.family)
    if (family) family.push(model)
    else groups.set(model.family, [model])
  }
  return groups
}

function moveInMenu(event: KeyboardEvent<HTMLDivElement>) {
  const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  event.preventDefault()
  const items = Array.from(event.currentTarget.querySelectorAll('button'))
  const index = items.findIndex(item => item === event.target)
  items[(index + step + items.length) % items.length]?.focus()
}

export function ModelPicker({ client, disabled, model, onSelect }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const expandedButton = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ChatError>()
  const [groups, setGroups] = useState<Map<string, ChatModel[]>>()

  async function load() {
    if (loading || groups?.size) return
    trigger.current?.focus()
    setLoading(true)
    setError(undefined)
    setGroups(undefined)
    try {
      const result = await client.listModels()
      if (!result.ok) setError(result.error)
      else setGroups(groupModels(result.value))
    } catch {
      setError('bridge')
    } finally {
      setLoading(false)
    }
  }

  function close() {
    setExpanded(null)
    setOpen(false)
  }

  function show() {
    setOpen(true)
    void load()
  }

  return (
    <div
      className={styles.picker}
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
          expandedButton.current?.focus()
          setExpanded(null)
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
        <span>{model?.name ?? 'Select model'}</span>
        <ChevronUp size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.popup} id={menuId}>
          {loading && <div className={styles.notice} role="status">Loading models…</div>}
          {(error || groups?.size === 0) && (
            <div className={styles.notice}>
              {error
                ? <span role="alert">{errorMessage[error]}</span>
                : <span role="status">No models available. Check your setup and retry.</span>}
              <button type="button" autoFocus onClick={load}>Retry</button>
            </div>
          )}
          {groups && groups.size > 0 && (
            <div role="menu" aria-label="Model family" className={styles.menu} onKeyDown={moveInMenu}>
              {Array.from(groups.keys(), (family, index) => (
                <button
                  key={family}
                  ref={expanded === family ? expandedButton : null}
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={expanded === family}
                  autoFocus={index === 0}
                  onClick={() => setExpanded(expanded === family ? null : family)}
                  onKeyDown={event => {
                    if (event.key === 'ArrowRight') {
                      event.preventDefault()
                      setExpanded(family)
                    }
                  }}
                >
                  {family}
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          {groups && expanded && (
            <div key={expanded} role="menu" aria-label={expanded} className={styles.menu} onKeyDown={moveInMenu}>
              {groups.get(expanded)?.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  role="menuitem"
                  autoFocus={index === 0}
                  onClick={() => {
                    close()
                    onSelect(option)
                  }}
                >
                  {option.name}
                  {option.id === model?.id && <Check size={15} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
