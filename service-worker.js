const APP_CACHE = 'madina-farm-app-v6.1';
const MAP_CACHE = 'madina-satellite-offline-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== APP_CACHE && k !== MAP_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url;

  // سيٽلائيٽ ۽ روڊ نقشي جا ٽائلز (Google / Esri / OSM) آف لائن لاءِ محفوظ ڪرڻ
  if (
    url.includes('mt0.google.com') ||
    url.includes('mt1.google.com') ||
    url.includes('mt2.google.com') ||
    url.includes('mt3.google.com') ||
    url.includes('arcgisonline.com') ||
    url.includes('tile.openstreetmap.org')
  ) {
    event.respondWith(
      caches.open(MAP_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const networkResp = await fetch(req);
          if (networkResp && networkResp.status === 200) {
            cache.put(req, networkResp.clone());
          }
          return networkResp;
        } catch (err) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // ايپ جا بنيادي اسڪرپٽ ۽ صفحو آف لائن لاءِ محفوظ ڪرڻ
  event.respondWith(
    caches.open(APP_CACHE).then(async (cache) => {
      try {
        const networkResp = await fetch(req);
        if (networkResp && networkResp.status === 200 && (req.url.startsWith(self.location.origin) || url.includes('unpkg.com') || url.includes('cdnjs.cloudflare.com'))) {
          cache.put(req, networkResp.clone());
        }
        return networkResp;
      } catch (err) {
        const cached = await cache.match(req);
        return cached || Response.error();
      }
    })
  );
});
