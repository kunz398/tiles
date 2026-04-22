const { contextBridge, ipcRenderer } = require('electron')
const fs = require('fs')
const path = require('path')

contextBridge.exposeInMainWorld('electronAPI', {
  readLinksJson: () => {
    const filePath = path.join(__dirname, 'links.json')
    const raw = fs.readFileSync(filePath, 'utf8')
    return JSON.parse(raw)
  },
  openInBrowser: (url, browser) => ipcRenderer.send('open-in-browser', { url, browser }),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.send('maximize-window'),
})
