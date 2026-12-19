import { app, BrowserWindow, nativeImage, nativeTheme } from 'electron'
import { join } from 'node:path'
import { selectSystemIcon } from '../shared/appearance'

let mainWindow: BrowserWindow | null = null

function iconPath(variant: 'light' | 'dark'): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'icons', `nebula-${variant}.png`)
  }

  return join(app.getAppPath(), 'build', 'generated', 'icons', `nebula-${variant}.png`)
}

function currentSystemIcon() {
  const variant = selectSystemIcon(nativeTheme.shouldUseDarkColors)
  return nativeImage.createFromPath(iconPath(variant))
}

function updateRunningIcon(): void {
  const icon = currentSystemIcon()

  if (process.platform === 'darwin') {
    app.dock?.setIcon(icon)
  } else {
    mainWindow?.setIcon(icon)
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 760,
    minHeight: 560,
    show: false,
    title: 'Nebula',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#171614' : '#ecebe6',
    icon: process.platform === 'darwin' ? undefined : currentSystemIcon(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const currentUrl = mainWindow?.webContents.getURL()
    if (currentUrl && url !== currentUrl) {
      event.preventDefault()
    }
  })
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault())

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    updateRunningIcon()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  nativeTheme.on('updated', updateRunningIcon)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
