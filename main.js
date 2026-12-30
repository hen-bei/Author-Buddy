const { app, BrowserWindow } = require('electron');

app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1000, height: 800, useContentSize: true });
  win.removeMenu();
  win.loadFile('index.html');
});

app.on('window-all-closed', () => app.quit());