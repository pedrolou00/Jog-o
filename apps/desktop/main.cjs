const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath } = require('node:url');

const devServerUrl = process.env.VITE_DEV_SERVER_URL;
const maxSaveBytes = 8 * 1024 * 1024;

function isTrustedRenderer(event) {
  const frameUrl = event.senderFrame?.url;
  if (!frameUrl) return false;
  if (devServerUrl) {
    try {
      return new URL(frameUrl).origin === new URL(devServerUrl).origin;
    } catch {
      return false;
    }
  }

  try {
    const resolvedFrame = path.resolve(fileURLToPath(frameUrl));
    const expectedPage = path.resolve(app.getAppPath(), 'dist', 'index.html');
    return resolvedFrame === expectedPage;
  } catch {
    return false;
  }
}

function requireTrustedRenderer(event) {
  if (!isTrustedRenderer(event)) throw new Error('Origem do aplicativo não autorizada.');
}

function campaignSavePath() {
  return path.join(app.getPath('userData'), 'saves', 'campaign.json');
}

ipcMain.handle('campaign:load', async (event) => {
  requireTrustedRenderer(event);
  try {
    const raw = await fs.readFile(campaignSavePath(), 'utf8');
    const envelope = JSON.parse(raw);
    if (envelope?.schemaVersion !== 1 || !envelope.campaign || typeof envelope.campaign !== 'object') {
      throw new Error('O arquivo de campanha tem um formato inválido.');
    }
    return envelope;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
});

ipcMain.handle('campaign:save', async (event, campaign) => {
  requireTrustedRenderer(event);
  if (!campaign || typeof campaign !== 'object' || Array.isArray(campaign)) {
    throw new TypeError('A campanha precisa ser um objeto.');
  }

  const envelope = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    campaign,
  };
  const serialized = JSON.stringify(envelope);
  if (Buffer.byteLength(serialized, 'utf8') > maxSaveBytes) {
    throw new RangeError('O arquivo de campanha excede o tamanho permitido.');
  }

  const destination = campaignSavePath();
  const temporary = `${destination}.tmp`;
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(temporary, serialized, 'utf8');
  await fs.rename(temporary, destination);
  return { schemaVersion: envelope.schemaVersion, savedAt: envelope.savedAt };
});

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#04060c',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (devServerUrl && url.startsWith(devServerUrl)) return;
    if (!devServerUrl && url.startsWith('file://')) return;
    event.preventDefault();
  });

  if (devServerUrl) window.loadURL(devServerUrl);
  else window.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.reino8bit.novasterras');
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
