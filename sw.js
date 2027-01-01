// Network first, offline copy as fallback: when online, a launch always gets the latest files.
// Change VERSION with every release: the page reloads itself when a new version takes over.
const VERSION = 'map-trainer-v70';
const FILES = ['./', 'index.html', 'countries.json', 'water.json', 'lite.json', 'manifest.webmanifest',
  'lib/d3.min.js', 'lib/topojson-client.min.js',
  'fonts/outfit-latin-500-normal.woff2', 'fonts/outfit-latin-700-normal.woff2',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-500-normal.woff2', 'fonts/inter-latin-600-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'i18n/ui.js', 'i18n/nl.json', 'i18n/fr.json', 'i18n/de.json', 'i18n/es.json', 'i18n/it.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(async c => {
      // the flag pictures too, listed in flags/index.json, so the flags quiz works offline
      const flags = await fetch('flags/index.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => []);
      return c.addAll([...FILES, 'flags/index.json', ...flags.map(f => 'flags/' + f)].map(f => new Request(f, {cache: 'no-cache'})));
    })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const fromCache = () => cache.match(req, {ignoreSearch: true});
    try {
      // revalidate with the server (cheap when unchanged); give up after 4 s on a poor connection
      const res = await Promise.race([
        fetch(req, {cache: 'no-cache'}),
        new Promise((_, no) => setTimeout(no, 4000))
      ]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return (await fromCache()) || fetch(req);
    }
  })());
});
