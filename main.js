const { app, BrowserWindow, ipcMain, dialog, globalShortcut, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

const SUPPORTED_EXT = ['.txt', '.md', '.pdf'];

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: Math.round(width * 0.4),
    height: Math.round(height * 0.7),
    x: Math.round(width * 0.3),
    y: Math.round(height * 0.1),
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: true,
    acceptFirstMouse: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.loadFile('index.html');

  const fileArg = process.argv.find(arg =>
    SUPPORTED_EXT.some(ext => arg.toLowerCase().endsWith(ext))
  );
  if (fileArg && fs.existsSync(fileArg)) {
    mainWindow.webContents.once('did-finish-load', async () => {
      const content = await readFile(fileArg);
      if (content) mainWindow.webContents.send('load-text', content);
    });
  }
}

async function readFile(filePath) {
  if (filePath.toLowerCase().endsWith('.pdf')) {
    return parsePdf(filePath);
  }
  return fs.readFileSync(filePath, 'utf-8');
}

async function parsePdf(filePath) {
  try {
    const pdfParse = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  } catch (err) {
    console.error('PDF parse error:', err.message);
    return null;
  }
}

app.whenReady().then(() => {
  createWindow();

  globalShortcut.register('CommandOrControl+Shift+T', () => {
    mainWindow.webContents.send('toggle-click-through');
  });

  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    mainWindow.webContents.send('toggle-pause');
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  app.quit();
});

ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Scripts', extensions: ['txt', 'md', 'pdf'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return readFile(result.filePaths[0]);
});

ipcMain.handle('parse-pdf', async (_, filePath) => {
  return parsePdf(filePath);
});

ipcMain.on('window-close', () => mainWindow.close());
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});

ipcMain.on('set-click-through', (_, enabled) => {
  mainWindow.setIgnoreMouseEvents(enabled, { forward: true });
});

ipcMain.handle('get-window-pos', () => mainWindow.getPosition());
ipcMain.on('move-window', (_, x, y) => mainWindow.setPosition(x, y));
