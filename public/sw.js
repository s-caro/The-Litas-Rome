/* Litas Rome service worker: installable app, and the last loaded pages readable offline.
   Pages: network first, fall back to the cached copy. Static files: cache first. */
const VERSION = 'litas-v1';
const STATIC = ['/offline.html', '/icons.svg', '/brand/logo.png', '/brand/logo-white.png', '/icons/icon-192.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(STATIC))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      // keep only the readable pages (home, events, calendar, archive, my signups)
      if (res.ok && /^\/($|eventi\/|calendario|archivio|iscrizioni|prossimo)/.test(url.pathname)) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('/offline.html'))));
    return;
  }
  if (url.pathname.startsWith('/_next/static/') || STATIC.includes(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })));
  }
});
