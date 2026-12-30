import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron'
import { join } from 'node:path'
import { registerChatIpc } from './chatIpc'
import { updateRunningIcon } from './appIcon'
import { createWindow } from './window'

app.whenReady().then(() => {
  const script = app.isPackaged
    ? join(process.resourcesPath, 'daedalus_chat.py')
    : join(app.getAppPath(), 'scripts', 'daedalus_chat.py')
  const trustWindow = registerChatIpc(ipcMain, script)
  createWindow(trustWindow)

  const updateIcons = () => updateRunningIcon(BrowserWindow.getAllWindows())
  nativeTheme.on('updated', updateIcons)
  app.once('will-quit', () => nativeTheme.removeListener('updated', updateIcons))

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(trustWindow)
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
