// Cabin Service Live Demo — WebRTC edition
// Zero-dependency Node server with two jobs only:
//   1. serve the demo page
//   2. SIGNALLING: match join codes and pass WebRTC introductions
//      (offer / answer / ICE candidates) between devices.
// Passenger data does NOT flow through this server once devices are paired —
// it travels directly between devices over WebRTC data channels.
// (If a WebRTC channel can't open, ops fall back to a server relay so the
// demo still works; the page shows which transport is live.)
// Run:  node server.js        then open http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');

// ---- session store --------------------------------------------------------
// code -> { createdAt, hostId, members: Map<clientId, {name, res}>, log: [] }
const sessions = new Map();
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

function newCode() {
  let code;
  do { code = String(Math.floor(100000 + Math.random() * 900000)); }
  while (sessions.has(code));
  return code;
}
setInterval(() => {
  const now = Date.now();
  for (const [code, s] of sessions) {
    if (now - s.createdAt > SESSION_TTL_MS) sessions.delete(code);
  }
}, 60000).unref();

function push(member, msg) {
  if (member && member.res) { try { member.res.write(`data: ${JSON.stringify(msg)}\n\n`); } catch (e) { /* gone */ } }
}
function broadcast(session, msg, exceptId) {
  for (const [id, m] of session.members) if (id !== exceptId) push(m, msg);
}
function memberNames(session) { return [...session.members.values()].map(x => x.name); }

// ---- helpers --------------------------------------------------------------
function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', c => { b += c; if (b.length > 2e6) req.destroy(); });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

// ---- server ---------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (p === '/api/session' && req.method === 'POST') {
    const code = newCode();
    sessions.set(code, { createdAt: Date.now(), hostId: null, members: new Map(), log: [] });
    return sendJson(res, 200, { code });
  }

  const m = p.match(/^\/api\/session\/(\d{6})\/(join|events|signal|send)$/);
  if (m) {
    const session = sessions.get(m[1]);
    if (!session) return sendJson(res, 404, { error: 'Session not found. Check the code.' });
    const action = m[2];

    if (action === 'join' && req.method === 'POST') {
      const body = await readBody(req).catch(() => null);
      if (!body || !body.clientId) return sendJson(res, 400, { error: 'Bad join request' });
      if (!session.members.has(body.clientId)) {
        session.members.set(body.clientId, { name: body.name || 'Device', res: null });
      }
      if (body.role === 'host') session.hostId = body.clientId;
      return sendJson(res, 200, { ok: true, hostId: session.hostId, members: memberNames(session) });
    }

    if (action === 'events' && req.method === 'GET') {
      const clientId = url.searchParams.get('clientId');
      const member = session.members.get(clientId);
      if (!member) return sendJson(res, 404, { error: 'Join first' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      member.res = res;
      push(member, { type: 'hello', members: memberNames(session), hostId: session.hostId });
      broadcast(session, { type: 'presence', members: memberNames(session), hostId: session.hostId }, clientId);
      const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 25000);
      req.on('close', () => {
        clearInterval(ping);
        member.res = null;
        session.members.delete(clientId);
        broadcast(session, { type: 'presence', members: memberNames(session), hostId: session.hostId }, null);
      });
      return;
    }

    // Signalling: pass one WebRTC introduction message to one device.
    if (action === 'signal' && req.method === 'POST') {
      const body = await readBody(req).catch(() => null);
      if (!body || !body.to || !body.data) return sendJson(res, 400, { error: 'Bad signal' });
      const target = session.members.get(body.to);
      if (!target) return sendJson(res, 404, { error: 'Peer not in session' });
      push(target, { type: 'signal', from: body.from, data: body.data });
      return sendJson(res, 200, { ok: true });
    }

    // Fallback relay for ops only when a WebRTC channel is unavailable.
    if (action === 'send' && req.method === 'POST') {
      const body = await readBody(req).catch(() => null);
      if (!body || !body.op) return sendJson(res, 400, { error: 'Bad op' });
      session.log.push(body.op);
      if (session.log.length > 2000) session.log.splice(0, session.log.length - 2000);
      broadcast(session, { type: 'op', op: body.op }, body.from || null);
      return sendJson(res, 200, { ok: true });
    }
  }

  if (req.method === 'GET') {
    const file = p === '/' ? 'index.html' : p.slice(1);
    const full = path.join(PUBLIC, file);
    if (full.startsWith(PUBLIC) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      return fs.createReadStream(full).pipe(res);
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  let lan = null;
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const i of ifaces || []) {
      if (i.family === 'IPv4' && !i.internal) { lan = i.address; break; }
    }
    if (lan) break;
  }
  console.log('');
  console.log('  Cabin Service Live Demo (WebRTC edition) is running:');
  console.log(`    On this laptop:   http://localhost:${PORT}`);
  if (lan) console.log(`    On your iPhone:   http://${lan}:${PORT}   (same Wi-Fi)`);
  console.log('');
  console.log('  Press Ctrl+C to stop.');
});
