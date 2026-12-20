import { BrowserWindow, nativeTheme } from 'electron'
import { join } from 'node:path'
import { resolveWorkspaceTheme } from '../shared/appearance'
import { themeColors } from '../shared/theme/colors'
import { currentSystemIcon, updateRunningIcon } from './appIcon'

export function createWindow(): void {
  const window = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 760,
    minHeight: 560,
    show: false,
    title: 'Nebula',
    backgroundColor: themeColors[resolveWorkspaceTheme('system', nativeTheme.shouldUseDarkColors)].workspace,
    icon: process.platform === 'darwin' ? undefined : currentSystemIcon(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, url) => {
    const currentUrl = window.webContents.getURL()
    if (currentUrl && url !== currentUrl) {
      event.preventDefault()
    }
  })
  window.webContents.on('will-attach-webview', (event) => event.preventDefault())

  window.once('ready-to-show', () => {
    window.show()
    updateRunningIcon([window])
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}
