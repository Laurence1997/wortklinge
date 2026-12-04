// 手机复习页离线 (1.0.49, Lucas 2026-12-04 选 8): the page opens without network once it has been opened online.
// · Pages (navigations) and version.json: network first, the cached copy only when there is no network, so a new
//   release still arrives at once and 新版本自动刷新 (1.0.30) keeps working.
// · /assets/*: file names carry a content hash, so cache first is always right; old versions are pruned on activate.
// · Supabase and everything off this site: never touched (the page queues answers itself while offline).
const CACHE = 'wk-m-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// The page sends the files it loaded (also those from before this worker took control, on the first visit), so they
// are cached; hashed files of older releases that the page no longer loads are dropped.
self.addEventListener('message', (e) => {
  const urls = ((e.data && e.data.cache) || []).filter(same).map((u) => new URL(u, self.location.href).href);
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => undefined))));
      const keep = new Set(urls);
      for (const k of await c.keys()) if (k.url.includes('/assets/') && !keep.has(k.url) && !k.url.includes('book')) await c.delete(k);
    }),
  );
});

function same(u) {
  try {
    return new URL(u, self.location.href).origin === self.location.origin;
  } catch {
    return false;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !same(req.url)) return;
  const url = new URL(req.url);
  if (url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }
  // Pages, version.json, icons, manifest: network first.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          // One copy per path: ?v=… (the update reload) and the bare page share it.
          caches.open(CACHE).then((c) => c.put(url.origin + url.pathname, copy));
        }
        return res;
      })
      .catch(() => caches.match(url.origin + url.pathname).then((hit) => hit || caches.match(req)).then((hit) => hit || Response.error())),
  );
});
