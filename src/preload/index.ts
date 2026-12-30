import { contextBridge, ipcRenderer } from 'electron'
import type { ChatClient } from '../shared/chat'

const chat: ChatClient = {
  listModels: () => ipcRenderer.invoke('chat:models'),
  send: request => ipcRenderer.invoke('chat:send', request)
}

if (process.isMainFrame) contextBridge.exposeInMainWorld('nebulaChat', chat)
