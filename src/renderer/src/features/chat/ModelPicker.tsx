import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Box, Check, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react'
import type { ChatClient, ChatError, ChatOption } from '../../../../shared/chat'
import { errorMessage } from './errors'
import { refreshSelection } from './sessions'
import type { ChatSelection } from './types'
import styles from './ModelPicker.module.css'

type Props = {
  client: ChatClient
  disabled: boolean
  sessionId: string | null
  selection: ChatSelection | null
  onSelect: (selection: ChatSelection) => void
  onOpenChange: (open: boolean) => void
  onRefresh: (options: ChatOption[]) => void
}

type Trigger = 'model' | 'effort'

function effortLabel(effort: string | null) {
  if (effort === null) return 'Default'
  if (effort === 'none') return 'None (Off)'
  return effort.charAt(0).toUpperCase() + effort.slice(1)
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

type EffortMenuProps = {
  candidate: ChatOption
  current?: string | null
  onBack: () => void
  onConfirm: (selection: ChatSelection) => void
}

function EffortMenu({ candidate, current, onBack, onConfirm }: EffortMenuProps) {
  return (
    <div className={`${styles.menu} ${styles.effort}`}>
      <button type="button" className={styles.back} aria-label="Back to models"
        title={candidate.modelName} onClick={onBack}>
        <ChevronLeft size={15} aria-hidden="true" />
        <span><strong>Effort</strong>{candidate.modelName}</span>
      </button>
      <div role="menu" aria-label="Effort" onKeyDown={moveInMenu}>
        {[null, ...candidate.supportedEfforts].map(effort => (
          <button
            key={effort ?? 'default'}
            type="button"
            role="menuitem"
            aria-label={effortLabel(effort)}
            aria-description={effort === null ? 'Use the service default' : undefined}
            aria-current={current === effort}
            autoFocus={effort === null}
            onClick={() => onConfirm({ model: candidate, effort })}
          >
            <span>{effortLabel(effort)}{effort === null && <small>Use service default</small>}</span>
            {current === effort && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ModelPicker({ client, disabled, sessionId, selection, onSelect, onRefresh, onOpenChange }: Props) {
  const model = selection?.model
  const level = selection?.effort !== undefined && selection.model.supportedEfforts.length
    ? effortLabel(selection.effort) : null
  const trigger = useRef<HTMLButtonElement>(null)
  const effortTrigger = useRef<HTMLButtonElement>(null)
  const expandedButton = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const [open, setOpen] = useState<Trigger | null>(null)
  const [expanded, setExpanded] = useState<{ familyId: string; focusId?: string }>()
  const [candidate, setCandidate] = useState<ChatOption | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ChatError>()
  const [groups, setGroups] = useState<Map<string, ChatOption[]>>()
  const generation = useRef(0)
  const pending = useRef(Promise.resolve())
  const expandedOptions = expanded && groups?.get(expanded.familyId)

  useLayoutEffect(() => {
    close()
    return () => { generation.current++ }
  }, [sessionId, client, disabled])

  useLayoutEffect(() => {
    onOpenChange(open !== null)
  }, [open, onOpenChange])

  function load(source: Trigger) {
    const current = ++generation.current
    setOpen(source)
    setCandidate(null)
    setExpanded(undefined)
    const origin = source === 'effort' ? effortTrigger : trigger
    origin.current?.focus()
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
          if (source === 'effort' && selection) {
            const refreshed = refreshSelection(selection, result.value)
            if (refreshed?.model.supportedEfforts.length) setCandidate(refreshed.model)
            else {
              trigger.current?.focus()
              setOpen('model')
            }
          }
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
    setCandidate(null)
    setExpanded(undefined)
    setOpen(null)
  }

  function confirm(choice: ChatSelection) {
    close()
    onSelect(choice)
  }

  function backToModels(option: ChatOption) {
    setCandidate(null)
    setExpanded({ familyId: option.familyId, focusId: option.bindingId })
    setOpen('model')
  }

  function triggerProps(source: Trigger) {
    return {
      disabled,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': open === source,
      'aria-controls': open === source ? menuId : undefined,
      onClick: () => open === source ? close() : load(source),
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault()
          if (open !== source) load(source)
        }
      }
    }
  }

  return (
    <div
      className={styles.picker}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={event => {
        if (event.key === 'Enter' && event.repeat) {
          event.preventDefault()
        } else if (event.key === 'Escape' && open) {
          event.preventDefault()
          close()
          const origin = open === 'effort' ? effortTrigger : trigger
          origin.current?.focus()
        } else if (event.key === 'ArrowLeft' && candidate) {
          event.preventDefault()
          backToModels(candidate)
        } else if (event.key === 'ArrowLeft' && expanded) {
          event.preventDefault()
          expandedButton.current?.focus()
          setExpanded(undefined)
        }
      }}
    >
      <button
        type="button"
        className={styles.trigger}
        ref={trigger}
        {...triggerProps('model')}
        title={disabled && !model ? 'Create a chat to select a model' : model?.modelName}
      >
        <Box size={15} aria-hidden="true" />
        <span>{model?.modelName ?? 'Select model'}</span>
        <ChevronUp size={13} aria-hidden="true" />
      </button>
      {level && (
        <>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className={`${styles.trigger} ${styles.level}`}
            ref={effortTrigger}
            {...triggerProps('effort')}
            aria-label={`Effort: ${level}`}
            title={selection?.effort === null ? 'Effort follows the service default' : level}
          >
            <span>{level}</span>
            <ChevronUp size={13} aria-hidden="true" />
          </button>
        </>
      )}
      {open && (
        <div className={styles.popup} id={menuId}>
          {loading && <div className={styles.notice} role="status">Loading models…</div>}
          {(error || groups?.size === 0) && (
            <div className={styles.notice}>
              {error
                ? <span role="alert">{errorMessage[error]}</span>
                : <span role="status">No models available. Check your setup and retry.</span>}
              <button type="button" autoFocus onClick={() => load(open)}>Retry</button>
            </div>
          )}
          {candidate && (
            <EffortMenu
              candidate={candidate}
              current={selection?.model.bindingId === candidate.bindingId ? selection.effort : undefined}
              onBack={() => backToModels(candidate)}
              onConfirm={confirm}
            />
          )}
          {!candidate && groups && groups.size > 0 && (
            <div role="menu" aria-label="Model family" className={styles.menu} onKeyDown={moveInMenu}>
              {Array.from(groups, ([familyId, options], index) => (
                <button
                  key={familyId}
                  ref={expanded?.familyId === familyId ? expandedButton : null}
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={expanded?.familyId === familyId}
                  autoFocus={!expanded && index === 0}
                  onClick={() => setExpanded(expanded?.familyId === familyId ? undefined : { familyId })}
                  onKeyDown={event => {
                    if (event.key === 'ArrowRight') {
                      event.preventDefault()
                      setExpanded({ familyId })
                    }
                  }}
                >
                  {options[0].familyName}
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          {!candidate && expandedOptions && (
            <div
              key={expanded?.familyId}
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
                  autoFocus={expanded?.focusId ? option.bindingId === expanded.focusId : index === 0}
                  aria-haspopup={option.supportedEfforts.length ? 'menu' : undefined}
                  onClick={() => {
                    if (option.supportedEfforts.length) setCandidate(option)
                    else confirm({ model: option })
                  }}
                  onKeyDown={event => {
                    if (event.key === 'ArrowRight' && option.supportedEfforts.length) {
                      event.preventDefault()
                      setCandidate(option)
                    }
                  }}
                >
                  {option.modelName}
                  {option.bindingId === model?.bindingId && <Check size={15} aria-hidden="true" />}
                  {option.supportedEfforts.length > 0 && <ChevronRight size={15} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
