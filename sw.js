/* HLC — service worker: rende l'app installabile e utilizzabile anche senza rete.
   Prima prova la rete (così gli aggiornamenti arrivano subito), se manca usa la copia salvata. */
const CACHE = 'hlc-v2';
const FILES = ['./','index.html','config.json','manifest.webmanifest','app.mjs?v=20261211a','engine.mjs','ui.mjs',
  'style.css?v=20261211a','icon.svg?v=20261211a','icon.svg','icon-192.png?v=20261211a','icon-512.png?v=20261211a','icon-maskable.png?v=20261211a'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: e.request.mode === 'navigate'}).then(r => r || caches.match('index.html'))));
});
