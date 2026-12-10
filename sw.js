// Offline-Nutzung: Beim ersten Besuch werden App und alle Inhalte gespeichert.
// Danach kommt alles sofort aus dem Speicher und wird im Hintergrund aktualisiert.
const CACHE = 'lernapp-englisch';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const list = await fetch('data/dateien.json', { cache: 'no-store' }).then(r => r.json());
    const cache = await caches.open(CACHE);
    const urls = ['./', ...list.app, ...list.files.map(f => 'data/' + f), 'data/dateien.json'];
    // einzeln laden, damit eine fehlende Datei nicht alles verhindert
    await Promise.all(urls.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then(res => { if(res.ok) cache.put(req, res.clone()); return res; });
    if(hit){ event.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  })());
});
