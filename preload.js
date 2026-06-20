const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  openFile: () => ipcRenderer.invoke('open-file'),
  parsePdf: (filePath) => ipcRenderer.invoke('parse-pdf', filePath),
  setClickThrough: (enabled) => ipcRenderer.send('set-click-through', enabled),
  onToggleClickThrough: (cb) => ipcRenderer.on('toggle-click-through', () => cb()),
  onTogglePause: (cb) => ipcRenderer.on('toggle-pause', () => cb()),
  onLoadText: (cb) => ipcRenderer.on('load-text', (_, text) => cb(text)),
  getWindowPos: () => ipcRenderer.invoke('get-window-pos'),
  moveWindow: (x, y) => ipcRenderer.send('move-window', x, y),
  windowClose: () => ipcRenderer.send('window-close'),
  windowMinimize: () => ipcRenderer.send('window-minimize'),
  windowMaximize: () => ipcRenderer.send('window-maximize'),
});
