
// Minimal Service Worker to enable "Add to Home Screen" / PWA installation
const CACHE_NAME = 'staffsnap-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Simple pass-through fetch handler
  // This is required for the browser to recognize the app as installable
  event.respondWith(fetch(event.request));
});
