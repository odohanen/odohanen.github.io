const { ipcRenderer } = require('electron');
window.toolbarAction = (a) => ipcRenderer.send('toolbar', a);
