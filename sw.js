/* v177 offline cache.
   - Pages: network-first with HTTP-cache revalidation (no stale HTML flash), cache fallback offline.
   - Fonts/icon/manifest: cache-first + background refresh, so Paperlogy is instant on repeat visits.
   - Fonts and icon are precached on install. */
const CACHE = 'home-wish-share-2-v177';
const PRECACHE = ['./fonts/Paperlogy-4Regular.woff2', './fonts/Paperlogy-7Bold.woff2', './icon-home.png', './manifest.webmanifest'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/__login')) return;
  const isAsset = /\.(?:woff2|png|webmanifest)$/.test(url.pathname);
  if (isAsset) {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
          return res;
        }).catch(() => hit || Response.error());
        return hit || net;
      })
    );
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && req.mode === 'navigate') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./', { ignoreSearch: true });
          return Response.error();
        })
      )
  );
});
