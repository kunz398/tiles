const { app, BrowserWindow, globalShortcut, ipcMain, shell } = require('electron')
const path = require('path')

function openInBrowser(url) {
  let parsed
  try { parsed = new URL(url) } catch { console.error('Bad URL:', url); return }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    console.error('Blocked non-http URL:', parsed.protocol); return
  }

  console.log('openInBrowser called:', parsed.href)

  async function doSystemOpen() {
    console.log('Calling shell.openExternal...')
    try {
      await shell.openExternal(parsed.href)
      console.log('shell.openExternal resolved OK')
    } catch (error) {
      console.error('shell.openExternal failed:', error)
      if (win) { win.show(); win.setFullScreen(true) }
    }
  }

  if (win) {
    // Exit fullscreen first, then minimize so the browser can take focus
    win.setFullScreen(false)
    win.minimize()
    setTimeout(doSystemOpen, 300)
  } else {
    doSystemOpen()
  }
}

ipcMain.on('open-in-browser', (_event, { url }) => openInBrowser(url))
ipcMain.on('minimize-window', () => { if (win) win.minimize() })
ipcMain.on('maximize-window', () => {
  if (!win) return
  if (win.isFullScreen()) {
    win.setFullScreen(false)
  } else {
    win.setFullScreen(true)
  }
})

let win

function createWindow() {
  win = new BrowserWindow({
    fullscreen: true,
    frame: true,
    backgroundColor: '#f4efe7',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.loadFile('index.html')

  // Intercept any in-window navigation to an external URL
  win.webContents.on('will-navigate', (event, url) => {
    const parsed = (() => { try { return new URL(url) } catch { return null } })()
    if (!parsed || parsed.protocol === 'file:') return
    event.preventDefault()
    console.log('will-navigate intercepted:', url)
    openInBrowser(url)
  })

  // Intercept window.open() calls
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.log('setWindowOpenHandler intercepted:', url)
    openInBrowser(url)
    return { action: 'deny' }
  })

  // Ctrl+Q — quit
  globalShortcut.register('Control+Q', () => app.quit())

  // Ctrl+Alt+Home — return to Tiles after browsing
  globalShortcut.register('Control+Alt+Home', () => {
    win.show()
    win.setFullScreen(true)
  })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll()
  app.quit()
})
