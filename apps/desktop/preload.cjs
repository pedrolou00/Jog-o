const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('K8Desktop', Object.freeze({
  isDesktop: true,
  campaign: Object.freeze({
    load: () => ipcRenderer.invoke('campaign:load'),
    save: (campaign) => ipcRenderer.invoke('campaign:save', campaign),
  }),
}));
