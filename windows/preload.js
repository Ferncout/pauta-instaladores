// O que a página pode pedir ao programa: só o necessário para a atualização.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('PautaPC', {
  info: () => ipcRenderer.sendSync('pauta-info'),
  pronto: () => ipcRenderer.send('pauta-pronto'),
  procura: () => ipcRenderer.invoke('pauta-procura'),
  recarrega: () => ipcRenderer.send('pauta-recarrega'),
});
