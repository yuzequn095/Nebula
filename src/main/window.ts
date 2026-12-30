import { app, BrowserWindow, nativeTheme, type WebContents } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { resolveWorkspaceTheme } from '../shared/appearance'
import { themeColors } from '../shared/theme/colors'
import { currentSystemIcon, updateRunningIcon } from './appIcon'

export function createWindow(trustWindow: (contents: WebContents, url: string) => void): void {
  const renderer = !app.isPackaged && process.env.ELECTRON_RENDERER_URL
    ? new URL(process.env.ELECTRON_RENDERER_URL).href
    : pathToFileURL(join(__dirname, '../renderer/index.html')).href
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
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  trustWindow(window.webContents, renderer)
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== renderer) {
      event.preventDefault()
    }
  })
  window.webContents.on('will-attach-webview', (event) => event.preventDefault())

  window.once('ready-to-show', () => {
    window.show()
    updateRunningIcon([window])
  })

  void window.loadURL(renderer)
}
