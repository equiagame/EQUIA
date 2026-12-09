// EQUIA: service worker (app instalable y juego sin conexion)
// - Codigo (html/js/json): primero la red (siempre la version nueva), si no hay conexion, la copia guardada.
// - Imagenes: la copia guardada al momento. Se guardan en 'equia-datos', que no se borra al cambiar
//   de version: ahi deja tambien js/instalar.js todos los paquetes para jugar sin internet.
//   Los paquetes llevan ?v=<huella>: si cambian, la direccion es otra y se descargan de nuevo.
// - El servidor online (/api/...) y otras webs nunca se guardan.
const VERSION = 'equia-v3';
const DATOS = 'equia-datos';
const BASICOS = ['./', './index.html', './manifest.webmanifest', './iconos/icono-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== DATOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/') || url.pathname.endsWith('/healthz')) return;
  const codigo = /\.(html|js|json|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (codigo) {
    // cache 'no-cache': pregunta siempre al servidor si hay version nueva (si no la hay, responde 304 sin descargar nada);
    // sin esto la cache del navegador servia el codigo viejo hasta 10 minutos despues de actualizar la web
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true })).then(r => r || caches.match('./index.html'))));
    return;
  }
  // imagenes: de la cache si estan; si no, de la red (y se guardan)
  e.respondWith(caches.open(DATOS).then(c => c.match(req).then(enCache => {
    if (enCache) {
      // las que no tienen huella (?v=) se renuevan por detras
      if (!url.search) fetch(req).then(r => { if (r.ok) c.put(req, r); }).catch(() => { });
      return enCache;
    }
    return fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
  })));
});
