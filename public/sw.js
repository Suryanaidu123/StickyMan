// Lightweight offline asset cache for the TYPING WARRIOR website (never runs in Electron file://).
// Never intercepts Supabase API calls or update manifests!
const CACHE_NAME = 'typing-warrior-shell-v2.1.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './typing-warrior-logo.png',
  './favicon.png',
  './audio/intro-music.wav',
  './audio/intro-sfx.wav',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Skip cross-origin (Supabase), installers, and live update manifests
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/updates/') || url.pathname.includes('/downloads/')) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

