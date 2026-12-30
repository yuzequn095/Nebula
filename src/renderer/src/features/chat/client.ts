import type { ChatClient } from '../../../../shared/chat'

const missing = { ok: false, error: 'configuration' } as const

export const desktopChat: ChatClient = {
  async listModels() {
    return window.nebulaChat?.listModels() ?? missing
  },
  async send(request) {
    return window.nebulaChat?.send(request) ?? missing
  }
}
