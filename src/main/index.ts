import { app, BrowserWindow, nativeTheme } from 'electron'
import { updateRunningIcon } from './appIcon'
import { createWindow } from './window'

app.whenReady().then(() => {
  createWindow()

  const updateIcons = () => updateRunningIcon(BrowserWindow.getAllWindows())
  nativeTheme.on('updated', updateIcons)
  app.once('will-quit', () => nativeTheme.removeListener('updated', updateIcons))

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
