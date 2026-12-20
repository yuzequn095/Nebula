import { app, type BrowserWindow, nativeImage, nativeTheme } from 'electron'
import { join } from 'node:path'
import { selectSystemIcon } from '../shared/appearance'

export function currentSystemIcon() {
  const variant = selectSystemIcon(nativeTheme.shouldUseDarkColors)
  const iconDirectory = app.isPackaged
    ? join(process.resourcesPath, 'icons')
    : join(app.getAppPath(), 'build', 'generated', 'icons')
  return nativeImage.createFromPath(join(iconDirectory, `nebula-${variant}.png`))
}

export function updateRunningIcon(windows: readonly BrowserWindow[]) {
  const icon = currentSystemIcon()

  if (process.platform === 'darwin') {
    app.dock?.setIcon(icon)
  } else {
    for (const window of windows) window.setIcon(icon)
  }
}
