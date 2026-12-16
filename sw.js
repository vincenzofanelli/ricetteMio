// Ricettario — Service Worker
// Incrementare CACHE_NAME a ogni pubblicazione su GitHub Pages: è ciò che fa comparire
// il pulsante giallo "Aggiornamento disponibile" e invalida la cache (anche su iPhone/iPad).
const CACHE_NAME = 'ricettario-v10';
const ASSETS = ['./', './index.html', './manifest.json', './icon-v5-192.png', './icon-v5-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
      .catch(err => console.warn('[SW] cache addAll:', err))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // tocca solo le cache di questa app: altre app sullo stesso dominio restano intatte
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ricettario-') && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isPagina = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  e.respondWith(
    isPagina
      // pagina: prima la rete (aggiornamenti subito), se offline la copia in cache
      ? fetch(e.request, { cache: 'no-cache' }).then(r => {
          const copia = r.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, copia));
          return r;
        }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
      : caches.match(e.request).then(c => c || fetch(e.request))
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.tipo === 'SKIP_WAITING') self.skipWaiting();
});
