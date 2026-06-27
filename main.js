const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const isDev = !app.isPackaged;

// Suppress EPIPE errors — these occur when stdout/stderr pipes break
// (e.g. renderer disconnects while server is logging)
process.stdout?.on?.('error', (err) => {
  if (err.code === 'EPIPE') return;
  throw err;
});
process.stderr?.on?.('error', (err) => {
  if (err.code === 'EPIPE') return;
  throw err;
});
process.on('uncaughtException', (err) => {
  if (err.code === 'EPIPE') return;
  console.error('[CutterPro] Uncaught:', err);
});

// MIME type map for serving static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.mjs':  'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.otf':  'font/otf',
  '.map':  'application/json',
};

/**
 * Start a local HTTP server to serve the Expo web export.
 */
function startLocalServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      console.log(`[Server] Request: ${req.url}`);
      let urlPath = decodeURIComponent(req.url.split('?')[0]);
      if (urlPath === '/') urlPath = '/index.html';

      let filePath = path.join(distDir, urlPath);

      // Security: prevent path traversal
      if (!filePath.startsWith(distDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      // If path is a directory, look for index.html inside
      try {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }
      } catch (e) {}

      // If file doesn't exist, fall back to index.html (SPA routing)
      if (!fs.existsSync(filePath)) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      try {
        const data = fs.readFileSync(filePath);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': data.length,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache',
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
        });
        res.end(data);
      } catch (err) {
        console.error(`[Server] 404: ${urlPath} -> ${filePath}`, err.message);
        res.writeHead(404);
        res.end('Not Found');
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      console.log(`[CutterPro] Local server at http://127.0.0.1:${port}`);
      console.log(`[CutterPro] Serving from: ${distDir}`);
      resolve(port);
    });

    server.on('error', reject);
  });
}

let mainWindow = null;

function createWindow(loadUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0F1520',
      symbolColor: '#FFFFFF',
    },
    show: false,
  });

  mainWindow.loadURL(loadUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Capture web console messages and print them in the terminal
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[WebConsole] ${message}`);
  });

  mainWindow.webContents.openDevTools();
}

app.whenReady().then(async () => {
  try {
    let loadUrl;

    if (isDev) {
      loadUrl = 'http://localhost:8081';
    } else {
      const distDir = path.join(__dirname, 'dist');
      console.log(`[CutterPro] __dirname = ${__dirname}`);
      console.log(`[CutterPro] distDir = ${distDir}`);
      console.log(`[CutterPro] distDir exists = ${fs.existsSync(distDir)}`);

      // List files in dist to verify
      try {
        const files = fs.readdirSync(distDir);
        console.log(`[CutterPro] dist contents: ${files.join(', ')}`);
      } catch (e) {
        console.error(`[CutterPro] Cannot read dist dir:`, e.message);
      }

      const port = await startLocalServer(distDir);
      loadUrl = `http://127.0.0.1:${port}`;
    }

    createWindow(loadUrl);

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(loadUrl);
    });
  } catch (err) {
    console.error('[CutterPro] Fatal error during initialization:', err);
    app.quit();
  }
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-serial-ports', async () => {
  return [];
});
