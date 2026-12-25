// Secure preload bridge exposing only safe, explicit IPC methods to the renderer.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('suryacoreDesktop', {
  isDesktop: true,
  platform: process.platform,
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  vaultGet: (key) => ipcRenderer.invoke('vault:get', key),
  vaultSet: (key, value) => ipcRenderer.invoke('vault:set', key, value),
  vaultDelete: (key) => ipcRenderer.invoke('vault:delete', key),
  musicImport: () => ipcRenderer.invoke('music:import'),
  musicDelete: (fileName) => ipcRenderer.invoke('music:delete', fileName),
  musicMetaGet: () => ipcRenderer.invoke('music:meta:get'),
  musicMetaSet: (meta) => ipcRenderer.invoke('music:meta:set', meta),
  // Incremental SHA-256 verified OTA shared-bundle updater
  updateState: () => ipcRenderer.invoke('update:state'),
  updateCheck: (manifestUrl) => ipcRenderer.invoke('update:check', manifestUrl),
  updateApply: (manifestUrl) => ipcRenderer.invoke('update:apply', manifestUrl),
  updateRollback: () => ipcRenderer.invoke('update:rollback'),
  updateRestart: () => ipcRenderer.invoke('update:restart'),
  onUpdateProgress: (cb) => {
    const handler = (_event, payload) => cb(payload);
    ipcRenderer.on('update:progress', handler);
    return () => ipcRenderer.removeListener('update:progress', handler);
  },
});
