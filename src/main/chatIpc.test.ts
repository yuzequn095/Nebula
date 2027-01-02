import { EventEmitter } from 'node:events'
import type { IpcMain, IpcMainInvokeEvent, WebContents } from 'electron'
import { beforeEach, expect, it, vi } from 'vitest'
import { registerChatIpc } from './chatIpc'
import { runChatProcess } from './chatProcess'

vi.mock('./chatProcess', () => ({ runChatProcess: vi.fn() }))
const run = vi.mocked(runChatProcess)
beforeEach(() => { run.mockReset() })

const option = {
  bindingId: 'Route:Alpha + 本地',
  familyId: 'family',
  familyName: 'Example',
  modelId: 'family/model',
  modelName: 'Model',
  serviceId: 'svc',
  serviceName: 'Local',
  supportedEfforts: ['none', 'low', 'high', 'max']
}
const invalidEfforts = [
  undefined, null, 1, false, {}, ['none'], '', ' ', ' low', 'high\n', 'default', 'DeFaUlT', 'a'.repeat(257)
]
const request = { bindingId: option.bindingId, messages: [{ role: 'user', content: '  你好\n' }] }
const invalid = { ok: false, error: 'invalid' }
const url = 'file:///app/renderer/index.html'

function setup() {
  const mainFrame = { url }
  const sender = Object.assign(new EventEmitter(), { mainFrame, getURL: () => url }) as unknown as WebContents
  const event = { sender, senderFrame: mainFrame } as IpcMainInvokeEvent
  const handlers = new Map<string, Parameters<IpcMain['handle']>[1]>()
  const trust = registerChatIpc({ handle: (name, handler) => handlers.set(name, handler) }, 'fixed.py')
  trust(sender, url)
  const send = handlers.get('chat:send')!
  const models = handlers.get('chat:models')!
  return { event, handlers, send, models, trust }
}

function deferProcess() {
  let finish!: () => void
  run.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ ok: false, error: 'bridge' })
  }))
  return () => finish()
}

it.each(['did-navigate', 'render-process-gone', 'destroyed'])(
  'releases both slots on %s without letting late completions release newer work',
  async reason => {
    const { event, send, models, trust } = setup()
    const other = setup().event
    trust(other.sender, url)
    const finishOldSend = deferProcess()
    const finishOldModels = deferProcess()
    const old = [send(event, request), models(event)]
    const signals = run.mock.calls.map(call => call[2])
    expect(signals).toHaveLength(2)
    event.sender.emit(reason)
    for (const signal of signals) expect(signal.aborted).toBe(true)

    const next = reason === 'destroyed' ? other : event
    const finishSend = deferProcess()
    const finishModels = deferProcess()
    const current = [send(next, request), models(next)]
    expect(run).toHaveBeenCalledTimes(4)
    for (const call of run.mock.calls.slice(2)) expect(call[2].aborted).toBe(false)
    finishOldSend()
    finishOldModels()
    await Promise.all(old)
    expect(await send(other, request)).toEqual({ ok: false, error: 'busy' })
    expect(await models(other)).toEqual({ ok: false, error: 'busy' })

    finishSend()
    finishModels()
    await Promise.all(current)
    run.mockResolvedValueOnce({ ok: true, value: { content: 'ready' } })
    expect(await send(next, request)).toMatchObject({ ok: true })
  }
)

it('keeps pending work through in-page, subframe, blocked and unrelated navigations', async () => {
  const { event, models, send, trust } = setup()
  const other = setup().event
  trust(other.sender, url)
  const finish = deferProcess()
  const pending = send(event, request)
  const signal = run.mock.lastCall![2]
  event.sender.emit('did-navigate-in-page')
  event.sender.emit('did-frame-navigate', {}, url, 200, 'OK', false)
  event.sender.emit('did-start-navigation')
  event.sender.emit('will-navigate')
  const finishModels = deferProcess()
  const query = models(other)
  other.sender.emit('did-navigate')
  expect(run.mock.lastCall![2].aborted).toBe(true)
  expect(signal.aborted).toBe(false)
  expect(await send(other, request)).toEqual({ ok: false, error: 'busy' })
  finish()
  finishModels()
  await Promise.all([pending, query])
})

it('accepts only the registered window and its exact main frame and document', async () => {
  const { event, handlers, models } = setup()
  expect([...handlers.keys()]).toEqual(['chat:models', 'chat:send'])
  expect(await models(setup().event)).toEqual(invalid)
  expect(await models({ ...event, senderFrame: setup().event.senderFrame })).toEqual(invalid)
  expect(await models({ ...event, senderFrame: null })).toEqual(invalid)
  Object.assign(event.sender.mainFrame, { url: url + '?unexpected' })
  expect(await models(event)).toEqual(invalid)
  expect(run).not.toHaveBeenCalled()
})

it('rejects extra arguments, malformed histories and renderer-supplied options before spawn', async () => {
  const { event, send, models } = setup()
  expect(await models(event, {})).toEqual(invalid)
  expect(await send(event, request, 'extra')).toEqual(invalid)
  for (const payload of [
    null, {}, { modelId: option.modelId, messages: request.messages },
    { ...request, op: 'send' }, { ...request, modelId: option.modelId },
    { ...request, endpoint: 'private' }, { ...request, serviceId: option.serviceId },
    { ...request, effort: 'none', reasoning: {} },
    { ...request, messages: [{ role: 'user', content: 'text', effort: 'high' }] },
    { ...request, messages: [] }, { ...request, messages: Array(1) },
    { ...request, messages: [{ role: 'assistant', content: 'wrong turn' }] },
    { ...request, messages: [{ role: 'user', content: ' ' }] },
    { ...request, messages: [{ role: 'user', content: 'text', id: 'ui' }] }
  ]) expect(await send(event, payload)).toEqual(invalid)
  expect(run).not.toHaveBeenCalled()
})

it('forwards only explicit native efforts and omits the key when returning to Default', async () => {
  const { event, send } = setup()
  run.mockResolvedValue({ ok: true, value: { content: 'answer' } })
  for (const effort of ['none', 'high', 'future-MiX', '🛰'.repeat(256)]) {
    await send(event, { ...request, effort })
    expect(run.mock.lastCall![1]).toStrictEqual({ op: 'send', ...request, effort })
  }
  await send(event, request)
  expect(run.mock.lastCall![1]).toStrictEqual({ op: 'send', ...request })
  expect(run).toHaveBeenCalledTimes(5)
})

it('rejects invalid effort overrides before starting a process', async () => {
  const { event, send } = setup()
  for (const effort of invalidEfforts) {
    expect(await send(event, { ...request, effort })).toEqual(invalid)
  }
  expect(run).not.toHaveBeenCalled()
})

it('allows one send at a time and releases only the two operation results', async () => {
  const { event, send, models } = setup()
  run.mockResolvedValueOnce({ ok: true, value: { content: '世界', extra: 'private' } })
  const response = send(event, request)
  expect(await send(event, request)).toEqual({ ok: false, error: 'busy' })
  expect(await response).toEqual({ ok: true, value: { content: '世界' } })
  expect(run).toHaveBeenCalledExactlyOnceWith('fixed.py', { op: 'send', ...request }, expect.anything())

  run.mockResolvedValueOnce({ ok: true, value: [{ ...option, endpoint: 'private' }] })
  expect(await models(event)).toEqual({ ok: true, value: [option] })
  expect(run).toHaveBeenLastCalledWith('fixed.py', { op: 'models' }, expect.anything())
})

it('passes empty and multi-family catalogs in order with only public fields', async () => {
  const { event, models } = setup()
  const entries = [
    option,
    {
      ...option, bindingId: 'other', familyId: 'beta', familyName: 'Beta', modelId: 'plain',
      modelName: 'Second', supportedEfforts: []
    },
    {
      ...option, bindingId: option.bindingId.toLowerCase(), serviceId: 'second',
      serviceName: 'Remote', supportedEfforts: ['future-MiX']
    }
  ]
  for (const catalog of [[], entries]) {
    run.mockResolvedValueOnce({ ok: true, value: catalog.map(entry => ({
      ...entry, protocol: 'private', serviceModelId: 'private', key: 'private', path: 'private'
    })) })
    expect(await models(event)).toEqual({ ok: true, value: catalog })
  }
})

it('rejects an entire catalog with malformed or duplicate native efforts', async () => {
  const { event, models } = setup()
  for (const supportedEfforts of [null, 'none', {}, ['low', 'low'], ...invalidEfforts.map(value => [value])]) {
    const entry = { ...option, bindingId: 'other', supportedEfforts }
    run.mockResolvedValueOnce({ ok: true, value: [option, entry] })
    expect(await models(event)).toEqual({ ok: false, error: 'bridge' })
  }
})

it('forwards opaque binding IDs and ordered history unchanged and returns a stale selection error', async () => {
  const { event, models, send } = setup()
  const bindingId = ' ' + '🛰'.repeat(254) + ' '
  const entry = { ...option, bindingId }
  const messages = [
    { role: 'user', content: 'First' },
    { role: 'assistant', content: 'Answer' },
    ...request.messages
  ]
  const stale = { ok: false, error: 'binding' }
  run.mockResolvedValueOnce({ ok: true, value: [entry] })
    .mockResolvedValueOnce({ ...stale, details: 'private' })
  expect(await models(event)).toEqual({ ok: true, value: [entry] })
  expect(await send(event, { bindingId, messages })).toEqual(stale)
  expect(run).toHaveBeenCalledTimes(2)
  expect(run).toHaveBeenLastCalledWith('fixed.py', { op: 'send', bindingId, messages }, expect.anything())
})

it('rejects the whole catalog for duplicates, invalid entries or unsendable IDs', async () => {
  const { event, models, send } = setup()
  const failure = { ok: false, error: 'bridge' }
  for (const value of [
    null, {}, [null], [option, { ...option, modelName: 'Duplicate', modelId: 'another' }],
    [{ family: 'Old', id: 'old/model', name: 'Old model' }]
  ]) {
    run.mockResolvedValueOnce({ ok: true, value })
    expect(await models(event)).toEqual(failure)
  }
  for (const field of Object.keys(option)) {
    for (const bad of [undefined, 123, '', ' \n', 'a'.repeat(257)]) {
      const entry = { ...option, bindingId: 'other', [field]: bad }
      run.mockResolvedValueOnce({ ok: true, value: [option, entry] })
      expect(await models(event)).toEqual(failure)
      if (field === 'bindingId') expect(await send(event, { ...request, bindingId: bad })).toEqual(invalid)
    }
  }
})

it('distinguishes malformed successes from explicitly blank replies', async () => {
  const { event, send } = setup()
  for (const value of [
    undefined, null, [], {}, { content: null }, { content: 1 }, { content: ['private'] },
    { content: 'answer', finish_reason: false }, { content: '', finish_reason: 0 }
  ]) {
    run.mockResolvedValueOnce({ ok: true, value })
    expect(await send(event, request)).toEqual({ ok: false, error: 'bridge' })
  }
  for (const content of ['', ' \t\n']) {
    run.mockResolvedValueOnce({ ok: true, value: { content } })
    expect(await send(event, request)).toEqual({ ok: false, error: 'empty' })
  }
  for (const finish_reason of [null, 'length']) {
    const value = { content: 'line 1\nline 2\n', finish_reason }
    run.mockResolvedValueOnce({ ok: true, value: { ...value, extra: 'private' } })
    expect(await send(event, request)).toEqual({ ok: true, value })
  }
})

it('sanitizes failures and aborts the child when its window is destroyed', async () => {
  const { event, send } = setup()
  run.mockResolvedValueOnce({ ok: false, error: 'private' })
    .mockRejectedValueOnce(new Error('private'))
    .mockResolvedValueOnce({ ok: true, value: { content: ' ' } })
  expect(await send(event, request)).toEqual({ ok: false, error: 'bridge' })
  expect(await send(event, request)).toEqual({ ok: false, error: 'bridge' })
  const pending = send(event, request)
  const signal = run.mock.lastCall![2]
  event.sender.emit('destroyed')
  expect(signal.aborted).toBe(true)
  expect(await pending).toEqual({ ok: false, error: 'empty' })
  expect(await send(event, request)).toEqual(invalid)
})
