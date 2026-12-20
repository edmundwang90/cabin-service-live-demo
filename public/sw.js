const CACHE_NAME = 'cabin-service-pwa-v53';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
  '/apple-touch-icon.png',
  '/icon-512.png',
  '/logo.png',
  '/qr.js',
  '/jsqr.js',
  '/zxing-reader.js',
  '/zxing_reader.wasm'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req, { cache: 'no-store' }).then(
      (res) => { clearTimeout(timer); resolve(res); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const findCached = async () =>
        (await cache.match(req)) ||
        (url.mode === 'navigate' || url.pathname === '/' ? await cache.match('/index.html') : null);

      // Instant 0ms response in Airplane Mode
      if (self.navigator && self.navigator.onLine === false) {
        const hit = await findCached();
        if (hit) return hit;
      }

      // Fast network-first (1.5s cap) with captive-portal protection:
      // only accept & cache genuine app responses (X-Cabin-App: 1, not redirected to a Wi-Fi login page)
      try {
        const fresh = await fetchWithTimeout(req, 1500);
        if (fresh && fresh.ok && !fresh.redirected && fresh.headers.get('X-Cabin-App') === '1') {
          cache.put(req, fresh.clone());
          if (url.pathname === '/') cache.put('/index.html', fresh.clone());
          return fresh;
        }
      } catch (e) {}

      const cached = await findCached();
      if (cached) return cached;

      return new Response('Offline — open once while connected to prepare for flight.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    })
  );
});
