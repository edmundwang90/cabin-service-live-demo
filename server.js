// Cabin Service Demo — Offline QR Sync Edition
// Zero-dependency static PWA server (HTTP + automatic local HTTPS for iPhone live camera).
// Run:  node server.js        then open http://localhost:3000
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const HTTPS_PORT = Number(process.env.HTTPS_PORT) || (PORT + 443);
const PUBLIC = path.resolve(__dirname, 'public');
const IS_CLOUD = Boolean(process.env.RENDER || process.env.NODE_ENV === 'production');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

function currentLanIp() {
  for (const [name, ifaces] of Object.entries(os.networkInterfaces())) {
    if (/^(lo|utun|awdl|llw|bridge|gif|stf|anpi)/i.test(name)) continue;
    for (const i of ifaces || []) {
      if (i.family === 'IPv4' && !i.internal) return i.address;
    }
  }
  return null;
}

let httpsActive = false;

function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (p === '/api/ping' && (req.method === 'GET' || req.method === 'HEAD')) {
    const lan = currentLanIp();
    const payload = {
      ok: true,
      hasWifi: IS_CLOUD ? true : Boolean(lan),
      lanHttpUrl: (!IS_CLOUD && lan) ? `http://${lan}:${PORT}/` : null,
      lanHttpsUrl: (!IS_CLOUD && lan && httpsActive) ? `https://${lan}:${HTTPS_PORT}/` : null
    };
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(payload));
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
    const full = path.resolve(PUBLIC, rel);
    if ((full === PUBLIC || full.startsWith(PUBLIC + path.sep)) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      const headers = {
        'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
        'X-Cabin-App': '1'
      };
      if (path.basename(full) === 'sw.js') headers['Service-Worker-Allowed'] = '/';
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(full).pipe(res);
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}

function tryStartLocalHttps() {
  if (IS_CLOUD) return;
  try {
    const lan = currentLanIp() || '127.0.0.1';
    const certDir = path.join(os.tmpdir(), 'cabin-service-local-tls-v2');
    fs.mkdirSync(certDir, { recursive: true });
    const keyPath = path.join(certDir, 'local.key');
    const crtPath = path.join(certDir, 'local.crt');
    if (!fs.existsSync(keyPath) || !fs.existsSync(crtPath)) {
      execFileSync('openssl', [
        'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '365',
        '-subj', `/CN=${lan}`,
        '-addext', `subjectAltName=IP:${lan},IP:127.0.0.1,DNS:localhost`,
        '-keyout', keyPath, '-out', crtPath
      ], { stdio: 'ignore' });
    }
    const tlsServer = https.createServer({
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(crtPath)
    }, handleRequest);
    tlsServer.on('error', () => { httpsActive = false; });
    tlsServer.listen(HTTPS_PORT, '0.0.0.0', () => { httpsActive = true; });
  } catch (e) {
    httpsActive = false;
  }
}

tryStartLocalHttps();

const server = http.createServer(handleRequest);
server.listen(PORT, '0.0.0.0', () => {
  const lan = currentLanIp();
  console.log('');
  console.log('  Cabin Service (Offline QR Sync) is running:');
  console.log(`    On this laptop:                 http://localhost:${PORT}`);
  if (lan) {
    console.log(`    On iPhone (Live Video Camera):  https://${lan}:${HTTPS_PORT}   (tap Advanced -> Visit Website once)`);
    console.log(`    On iPhone (Plain HTTP):         http://${lan}:${PORT}`);
  }
  console.log('');
  console.log('  Press Ctrl+C to stop.');
});
