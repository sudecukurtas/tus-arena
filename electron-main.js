const fs = require('fs');
const path = require('path');

process.on('uncaughtException', (err) => {
  fs.writeFileSync(path.join(__dirname, 'electron-error.log'), 'Uncaught: ' + err.stack);
});

try {
  const { app, BrowserWindow } = require('electron');
  const http = require('http');

  const MIME_TYPES = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
  };

  let localServer = null;
  let currentPort = null;

  function startServer(callback) {
    if (currentPort) {
      callback(currentPort);
      return;
    }

    localServer = http.createServer((req, res) => {
      let reqUrl = req.url.split('?')[0];
      if (reqUrl === '/') reqUrl = '/index.html';
      const filePath = path.join(__dirname, 'dist', reqUrl);

      fs.readFile(filePath, (err, data) => {
        if (err) {
          fs.readFile(path.join(__dirname, 'dist', 'index.html'), (err2, indexData) => {
            if (err2) {
              res.writeHead(404);
              res.end('Not found');
            } else {
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end(indexData);
            }
          });
        } else {
          const ext = path.extname(filePath).toLowerCase();
          const contentType = MIME_TYPES[ext] || 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': contentType });
          res.end(data);
        }
      });
    });

    localServer.listen(0, '127.0.0.1', () => {
      currentPort = localServer.address().port;
      fs.writeFileSync(path.join(__dirname, 'electron-port.txt'), 'PORT:' + currentPort);
      callback(currentPort);
    });
  }

  function createWindow(port) {
    const win = new BrowserWindow({
      width: 440,
      height: 880,
      minWidth: 380,
      minHeight: 700,
      title: 'TUS ARENA - Soru, Spot & 1v1 Düello',
      autoHideMenuBar: true,
      backgroundColor: '#F8FAFC',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    win.loadURL(`http://127.0.0.1:${port}`);
  }

  app.whenReady().then(() => {
    startServer((port) => {
      createWindow(port);
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        startServer((port) => createWindow(port));
      }
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) localServer.close();
    if (process.platform !== 'darwin') app.quit();
  });

} catch (e) {
  fs.writeFileSync(path.join(__dirname, 'electron-error.log'), 'Init error: ' + e.stack);
}
