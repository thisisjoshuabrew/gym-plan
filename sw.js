/* Offline cache for Gym Plan.
   Every file the app needs is stored on install, so it opens with no signal.
   Requests are answered from the cache straight away and refreshed in the
   background, so a new version shows up the next time the app is opened.
   Bump VERSION when files are added or removed from SHELL. */
const VERSION = 'gym-plan-v3';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'fonts/inter-tight.woff2',
  'fonts/jetbrains-mono.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  ev.respondWith(caches.open(VERSION).then(async cache => {
    // Pages share one cache entry, so any launch URL (with or without a query) works offline.
    const key = req.mode === 'navigate' ? './' : req;
    const cached = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    const fresh = fetch(req).then(res => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    if (cached) {
      ev.waitUntil(fresh.catch(() => {}));
      return cached;
    }
    return fresh;
  }));
});
