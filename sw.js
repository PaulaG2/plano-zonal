/* Service worker: un script que el navegador ejecuta aparte de la página
   y que puede responder a sus peticiones aunque no haya internet. */
const PREFIX = 'plano-zonal-';
const CACHE = PREFIX + 'v1';      // cambia el número (v2, v3…) si cambias la lista FILES
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];

// 1. Primera visita: descarga y guarda todos los archivos
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

// 2. Al activarse: borra solo las copias antiguas de esta web
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// 3. En cada petición: responde con la copia guardada y, si hay internet,
//    la renueva por detrás para la próxima visita
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request).then(response => {
      if (response.ok && !response.redirected) cache.put(request, response.clone());
      return response;
    });
    if (saved) { event.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh.catch(() => request.mode === 'navigate' ? cache.match('./') : Response.error());
  })());
});
