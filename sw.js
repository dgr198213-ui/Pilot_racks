const CACHE = 'pilot-racks-shell-v10';
const SHELL = ['./', './index.html', './favicon.svg', './app/styles.css', './app/app.js', './app/reportes.mjs', './app/hallazgos.mjs', './app/local/almacen-local.js', './certificacion/datos-tecnicos.mjs', './certificacion/croquis.mjs', './certificacion/expediente.mjs', './certificacion/informe-html.mjs', './certificacion/hallazgos.mjs', './manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
