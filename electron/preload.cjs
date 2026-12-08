const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ironLineDesktop', {
  isDesktop: true,
  platform: process.platform,
});
