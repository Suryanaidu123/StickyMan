// TYPING WARRIOR Windows Desktop Main Process (Electron)
// Features:
// - Encrypted offline session & progress vault using Windows DPAPI (Electron safeStorage)
// - Persistent local music library under userData/music/ (MP3, WAV, OGG — never deleted on updates!)
// - Custom suryacore-music:// protocol for seamless offline audio streaming
// - Real SHA-256 verified incremental shared-bundle OTA updates with automatic rollback safety!
// - Single-instance lock, clean gaming window, F11 fullscreen support

const { app, BrowserWindow, ipcMain, dialog, protocol, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const APP_ID = 'com.suryacore.typingwarrior';
app.setAppUserModelId(APP_ID);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'suryacore-music',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
]);

function getMusicDir() {
  const dir = path.join(app.getPath('userData'), 'music');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getVaultPath() {
  return path.join(app.getPath('userData'), 'suryacore-vault.dat');
}

function getMusicMetaPath() {
  return path.join(app.getPath('userData'), 'playlists.json');
}

function getUpdatesRoot() {
  const dir = path.join(app.getPath('userData'), 'web-updates');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getUpdateStatePath() {
  return path.join(app.getPath('userData'), 'active-web-update.json');
}

function getBundledDistDir() {
  return path.join(__dirname, '..', 'dist');
}

function readUpdateState() {
  const file = getUpdateStatePath();
  const base = {
    bundledVersion: app.getVersion(),
    activeVersion: app.getVersion(),
    activeDir: null,
    previousVersion: null,
    previousDir: null,
    history: [],
    lastCheckedAt: null,
  };
  if (!fs.existsSync(file)) return base;
  try {
    return { ...base, ...JSON.parse(fs.readFileSync(file, 'utf8')), bundledVersion: app.getVersion() };
  } catch {
    return base;
  }
}

function writeUpdateState(state) {
  fs.writeFileSync(getUpdateStatePath(), JSON.stringify(state, null, 2), 'utf8');
  return state;
}

function compareVersions(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return sha256Buffer(fs.readFileSync(filePath));
}

function safeRelPath(rel) {
  const norm = String(rel || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm || norm.includes('..') || /^[a-zA-Z]:/.test(norm)) {
    throw new Error(`Rejected unsafe update path: ${rel}`);
  }
  return norm;
}

function readEncryptedVault() {
  const file = getVaultPath();
  if (!fs.existsSync(file)) return {};
  try {
    const buf = fs.readFileSync(file);
    if (safeStorage.isEncryptionAvailable()) {
      return JSON.parse(safeStorage.decryptString(buf));
    }
    return JSON.parse(buf.toString('utf8'));
  } catch {
    return {};
  }
}

function writeEncryptedVault(data) {
  const file = getVaultPath();
  const raw = JSON.stringify(data);
  if (safeStorage.isEncryptionAvailable()) {
    fs.writeFileSync(file, safeStorage.encryptString(raw));
  } else {
    fs.writeFileSync(file, raw, 'utf8');
  }
  return true;
}

function getActiveEntryHtml() {
  const state = readUpdateState();
  if (state.activeDir) {
    const candidate = path.join(state.activeDir, 'index.html');
    if (fs.existsSync(candidate)) {
      return { file: candidate, version: state.activeVersion, isOta: true };
    }
  }
  const bundled = path.join(getBundledDistDir(), 'index.html');
  return { file: bundled, version: app.getVersion(), isOta: false };
}

function resolveCurrentAssetRoot() {
  const state = readUpdateState();
  if (state.activeDir && fs.existsSync(path.join(state.activeDir, 'index.html'))) {
    return state.activeDir;
  }
  return getBundledDistDir();
}

let mainWindow = null;

function sendUpdateProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update:progress', payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 620,
    title: 'TYPING WARRIOR',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#050712',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const active = getActiveEntryHtml();
  if (app.isPackaged || fs.existsSync(active.file)) {
    mainWindow.loadFile(active.file);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }

  // Automatic rollback safety if an OTA web bundle fails to load!
  mainWindow.webContents.on('did-fail-load', (_event, _code, _desc, _url, isMainFrame) => {
    if (!isMainFrame) return;
    const state = readUpdateState();
    if (state.activeDir) {
      const prevDir = state.previousDir && fs.existsSync(path.join(state.previousDir, 'index.html'))
        ? state.previousDir
        : null;
      const rolled = {
        ...state,
        activeDir: prevDir,
        activeVersion: prevDir ? state.previousVersion : app.getVersion(),
        previousDir: null,
        previousVersion: null,
      };
      writeUpdateState(rolled);
      const fallback = prevDir
        ? path.join(prevDir, 'index.html')
        : path.join(getBundledDistDir(), 'index.html');
      mainWindow.loadFile(fallback);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  protocol.registerFileProtocol('suryacore-music', (request, callback) => {
    try {
      const requested = decodeURIComponent(request.url.replace('suryacore-music://', '').split('?')[0]);
      const safeName = path.basename(requested);
      const target = path.join(getMusicDir(), safeName);
      if (fs.existsSync(target)) {
        callback({ path: target });
      } else {
        callback({ error: -6 });
      }
    } catch {
      callback({ error: -2 });
    }
  });

  // ===== IPC: Encrypted Offline Vault =====
  ipcMain.handle('vault:get', (_e, key) => {
    const vault = readEncryptedVault();
    return key ? vault[key] ?? null : vault;
  });

  ipcMain.handle('vault:set', (_e, key, value) => {
    const vault = readEncryptedVault();
    vault[key] = value;
    return writeEncryptedVault(vault);
  });

  ipcMain.handle('vault:delete', (_e, key) => {
    const vault = readEncryptedVault();
    delete vault[key];
    return writeEncryptedVault(vault);
  });

  // ===== IPC: Persistent Local Music Library (survives updates & offline!) =====
  ipcMain.handle('music:import', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Personal Songs (Stored Offline)',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return [];

    const musicDir = getMusicDir();
    const imported = [];
    for (const srcPath of res.filePaths) {
      const ext = path.extname(srcPath).toLowerCase();
      if (!['.mp3', '.wav', '.ogg'].includes(ext)) continue;
      const id = `trk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const fileName = `${id}${ext}`;
      const destPath = path.join(musicDir, fileName);
      fs.copyFileSync(srcPath, destPath);
      const stat = fs.statSync(destPath);
      const baseTitle = path.basename(srcPath, ext).replace(/[_-]+/g, ' ').trim();
      imported.push({
        id,
        fileName,
        title: baseTitle || 'Untitled Track',
        url: `suryacore-music://${encodeURIComponent(fileName)}`,
        size: stat.size,
        addedAt: new Date().toISOString(),
        persistent: true,
      });
    }
    return imported;
  });

  ipcMain.handle('music:delete', (_e, fileName) => {
    if (!fileName) return false;
    const safeName = path.basename(fileName);
    const target = path.join(getMusicDir(), safeName);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      return true;
    }
    return false;
  });

  ipcMain.handle('music:meta:get', () => {
    const p = getMusicMetaPath();
    if (!fs.existsSync(p)) return null;
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      return null;
    }
  });

  ipcMain.handle('music:meta:set', (_e, meta) => {
    fs.writeFileSync(getMusicMetaPath(), JSON.stringify(meta, null, 2), 'utf8');
    return true;
  });

  // ===== IPC: Real Incremental SHA-256 Verified Shared-Bundle OTA Updater =====
  ipcMain.handle('update:state', () => {
    const state = readUpdateState();
    return {
      ...state,
      canRollback: Boolean(state.previousDir && fs.existsSync(path.join(state.previousDir, 'index.html'))),
    };
  });

  ipcMain.handle('update:check', async (_e, manifestUrl) => {
    const state = readUpdateState();
    try {
      const url = String(manifestUrl || '').trim();
      if (!/^https?:\/\//i.test(url)) {
        return { ok: false, error: 'Invalid update manifest URL.' };
      }
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        return { ok: false, error: `Update server returned HTTP ${res.status}.` };
      }
      const manifest = await res.json();
      if (!manifest?.version || !Array.isArray(manifest.files)) {
        return { ok: false, error: 'Malformed update manifest.' };
      }

      const currentRoot = resolveCurrentAssetRoot();
      let changedFiles = 0;
      let changedBytes = 0;
      for (const f of manifest.files) {
        const rel = safeRelPath(f.path);
        const localFile = path.join(currentRoot, ...rel.split('/'));
        const localHash = sha256File(localFile);
        if (localHash !== f.sha256) {
          changedFiles += 1;
          changedBytes += f.size || 0;
        }
      }

      const versionNewer = compareVersions(manifest.version, state.activeVersion) > 0;
      const updateAvailable = versionNewer || changedFiles > 0;

      const updatedState = writeUpdateState({
        ...state,
        lastCheckedAt: new Date().toISOString(),
      });

      return {
        ok: true,
        updateAvailable,
        requiresInstaller:
          manifest.minDesktopRuntime && compareVersions(manifest.minDesktopRuntime, app.getVersion()) > 0,
        currentVersion: updatedState.activeVersion,
        bundledVersion: app.getVersion(),
        latestVersion: manifest.version,
        releaseNotes: manifest.releaseNotes || '',
        updateHistory: manifest.updateHistory || [],
        changedFiles,
        changedBytes,
        totalBytes: manifest.totalBytes || 0,
      };
    } catch (err) {
      return { ok: false, error: err.message || 'Unable to reach update server.' };
    }
  });

  ipcMain.handle('update:apply', async (_e, manifestUrl) => {
    const state = readUpdateState();
    const url = String(manifestUrl || '').trim();
    const baseUrl = url.slice(0, url.lastIndexOf('/') + 1);
    const stagingDir = path.join(getUpdatesRoot(), `staging_${Date.now()}`);
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching manifest.`);
      const manifest = await res.json();
      if (!manifest?.version || !Array.isArray(manifest.files)) {
        throw new Error('Malformed update manifest.');
      }

      fs.mkdirSync(stagingDir, { recursive: true });
      const currentRoot = resolveCurrentAssetRoot();
      const total = manifest.files.length;
      let downloaded = 0;
      let reused = 0;

      for (let i = 0; i < total; i++) {
        const f = manifest.files[i];
        const rel = safeRelPath(f.path);
        const dest = path.join(stagingDir, ...rel.split('/'));
        fs.mkdirSync(path.dirname(dest), { recursive: true });

        const existingPath = path.join(currentRoot, ...rel.split('/'));
        if (sha256File(existingPath) === f.sha256) {
          fs.copyFileSync(existingPath, dest);
          reused += 1;
        } else {
          const fileUrl = `${baseUrl}${safeRelPath(f.url || `files/${rel}`)}`;
          const fr = await fetch(fileUrl, { cache: 'no-store' });
          if (!fr.ok) throw new Error(`Failed downloading ${rel} (HTTP ${fr.status}).`);
          const buf = Buffer.from(await fr.arrayBuffer());
          const actualHash = sha256Buffer(buf);
          if (actualHash !== f.sha256) {
            throw new Error(`Checksum mismatch on ${rel}! Update aborted for security.`);
          }
          fs.writeFileSync(dest, buf);
          downloaded += 1;
        }

        sendUpdateProgress({
          current: i + 1,
          total,
          percent: Math.round(((i + 1) / total) * 100),
          file: rel,
          downloaded,
          reused,
        });
      }

      // Verify index.html exists in staging before promoting!
      if (!fs.existsSync(path.join(stagingDir, 'index.html'))) {
        throw new Error('Update package missing index.html entry point.');
      }

      const finalDir = path.join(getUpdatesRoot(), `v_${manifest.version}_${Date.now()}`);
      fs.renameSync(stagingDir, finalDir);

      const newHistory = [
        {
          version: manifest.version,
          installedAt: new Date().toISOString(),
          downloadedFiles: downloaded,
          reusedFiles: reused,
          notes: manifest.releaseNotes || '',
        },
        ...(state.history || []),
      ].slice(0, 12);

      const nextState = writeUpdateState({
        ...state,
        previousVersion: state.activeVersion,
        previousDir: state.activeDir || null,
        activeVersion: manifest.version,
        activeDir: finalDir,
        history: newHistory,
      });

      return { ok: true, state: nextState, downloaded, reused };
    } catch (err) {
      if (fs.existsSync(stagingDir)) {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      }
      return { ok: false, error: err.message || 'Update failed and was safely rolled back.' };
    }
  });

  ipcMain.handle('update:rollback', () => {
    const state = readUpdateState();
    const hasPrev = state.previousDir && fs.existsSync(path.join(state.previousDir, 'index.html'));
    const nextState = writeUpdateState({
      ...state,
      activeDir: hasPrev ? state.previousDir : null,
      activeVersion: hasPrev ? state.previousVersion : app.getVersion(),
      previousDir: null,
      previousVersion: null,
    });
    if (mainWindow && !mainWindow.isDestroyed()) {
      const target = hasPrev
        ? path.join(nextState.activeDir, 'index.html')
        : path.join(getBundledDistDir(), 'index.html');
      mainWindow.loadFile(target);
    }
    return { ok: true, state: nextState };
  });

  ipcMain.handle('update:restart', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const active = getActiveEntryHtml();
      mainWindow.loadFile(active.file);
      return true;
    }
    app.relaunch();
    app.exit(0);
    return true;
  });

  // ===== IPC: App Info & Window =====
  ipcMain.handle('app:info', () => {
    const state = readUpdateState();
    return {
      version: state.activeVersion,
      bundledVersion: app.getVersion(),
      platform: process.platform,
      isDesktop: true,
      musicDir: getMusicDir(),
    };
  });

  ipcMain.handle('window:toggleFullscreen', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
