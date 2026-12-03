// Minimal service worker to enable PWA installability (beforeinstallprompt)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Network-first pass-through; avoids stale caching of live game assets/APIs
});
