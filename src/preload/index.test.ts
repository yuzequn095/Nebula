import { afterEach, expect, it, vi } from 'vitest'
import type { ChatClient } from '../shared/chat'

const { expose, invoke } = vi.hoisted(() => ({ expose: vi.fn(), invoke: vi.fn() }))
vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld: expose },
  ipcRenderer: { invoke }
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
  vi.clearAllMocks()
})

it('passes the binding request through the two existing chat channels', async () => {
  vi.stubGlobal('process', { ...process, isMainFrame: true })
  await import('./index')
  expect(expose).toHaveBeenCalledExactlyOnceWith('nebulaChat', expect.any(Object))
  const chat: ChatClient = expose.mock.calls[0][1]
  const request = {
    bindingId: 'Trial #42',
    messages: [{ role: 'user' as const, content: 'Hello' }]
  }
  await chat.listModels()
  await chat.send({ ...request, effort: 'none' })
  await chat.send(request)
  expect(invoke.mock.calls).toStrictEqual([
    ['chat:models'],
    ['chat:send', { ...request, effort: 'none' }],
    ['chat:send', request]
  ])
})

it('does not expose the bridge in subframes', async () => {
  vi.stubGlobal('process', { ...process, isMainFrame: false })
  await import('./index')
  expect(expose).not.toHaveBeenCalled()
})
