import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Box, Check, ChevronRight, ChevronUp } from 'lucide-react'
import type { ChatClient, ChatError, ChatOption } from '../../../../shared/chat'
import { errorMessage } from './errors'
import styles from './ModelPicker.module.css'

type Props = {
  client: ChatClient
  disabled: boolean
  sessionId: string | null
  model: ChatOption | null
  onSelect: (model: ChatOption) => void
  onRefresh: (options: ChatOption[]) => void
}

function groupModels(models: ChatOption[]) {
  const groups = new Map<string, ChatOption[]>()
  for (const model of models) {
    const family = groups.get(model.familyId)
    if (family) family.push(model)
    else groups.set(model.familyId, [model])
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

export function ModelPicker({ client, disabled, sessionId, model, onSelect, onRefresh }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const expandedButton = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ChatError>()
  const [groups, setGroups] = useState<Map<string, ChatOption[]>>()
  const generation = useRef(0)
  const pending = useRef(Promise.resolve())
  const expandedOptions = expanded ? groups?.get(expanded) : undefined

  useLayoutEffect(() => {
    setOpen(false)
    setExpanded(null)
    return () => { generation.current++ }
  }, [sessionId, client, disabled])

  function load() {
    const current = ++generation.current
    trigger.current?.focus()
    setLoading(true)
    setError(undefined)
    setGroups(undefined)

    // IPC accepts one lookup at a time. Reopening waits for a dismissed
    // request to finish, then queries the current catalog from scratch.
    pending.current = pending.current.then(async () => {
      if (current !== generation.current) return
      try {
        const result = await client.listModels()
        if (current !== generation.current) return
        if (!result.ok) setError(result.error)
        else {
          setGroups(groupModels(result.value))
          onRefresh(result.value)
        }
      } catch {
        if (current === generation.current) setError('bridge')
      } finally {
        if (current === generation.current) setLoading(false)
      }
    })
  }

  function close() {
    generation.current++
    setExpanded(null)
    setOpen(false)
  }

  function show() {
    if (open) return
    setOpen(true)
    load()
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
        title={disabled && !model ? 'Create a chat to select a model' : model?.modelName}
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
        <span>{model?.modelName ?? 'Select model'}</span>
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
              {Array.from(groups, ([familyId, options], index) => (
                <button
                  key={familyId}
                  ref={expanded === familyId ? expandedButton : null}
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={expanded === familyId}
                  autoFocus={index === 0}
                  onClick={() => setExpanded(expanded === familyId ? null : familyId)}
                  onKeyDown={event => {
                    if (event.key === 'ArrowRight') {
                      event.preventDefault()
                      setExpanded(familyId)
                    }
                  }}
                >
                  {options[0].familyName}
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          {expandedOptions && (
            <div
              key={expanded}
              role="menu"
              aria-label={expandedOptions[0].familyName}
              className={styles.menu}
              onKeyDown={moveInMenu}
            >
              {expandedOptions.map((option, index) => (
                <button
                  key={option.bindingId}
                  type="button"
                  role="menuitem"
                  aria-current={option.bindingId === model?.bindingId}
                  autoFocus={index === 0}
                  onClick={() => {
                    close()
                    onSelect(option)
                  }}
                >
                  {option.modelName}
                  {option.bindingId === model?.bindingId && <Check size={15} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
