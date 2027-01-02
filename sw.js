const CACHE = 'pilot-racks-shell-v16';
const SHELL = ['./', './index.html', './favicon.svg', './app/styles.css', './app/informe.css', './app/app.js', './app/reportes.mjs', './app/validacion-integral.mjs', './app/local/almacen-local.js', './certificacion/datos-tecnicos.mjs', './certificacion/croquis.mjs', './certificacion/hallazgos.mjs', './certificacion/expediente.mjs', './certificacion/informe-html.mjs', './certificacion/validaciones-consolidadas.mjs', './certificacion/certificado.mjs', './certificacion/planos-estanteria.mjs', './certificacion/informe-consolidado-html.mjs', './manifest.webmanifest'];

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
