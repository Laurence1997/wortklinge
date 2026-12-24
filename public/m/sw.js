// 手机复习页离线 (1.0.49, Lucas 2026-12-04 选 8): the page opens without network once it has been opened online.
// · Pages (navigations): network first, the cached copy when there is no network, so a new release still arrives at once
//   and 新版本自动刷新 (1.0.30) keeps working. The network gets 1 s (1.0.113): a phone with a signal but no internet (the
//   underground, a hotel's Wi-Fi) answers nothing at all, and the screen stayed white until the browser gave up. A
//   reload for a release (?v=) gets 6 s, or it would come back as the old page.
// · A page goes into the cache last, once every file it names is there (1.0.113): the cached page always opens. Before,
//   it went in at once, and a network that broke off in between left a page without its code.
// · /assets/*: file names carry a content hash, so cache first is always right; old versions leave the cache once the
//   newer page is complete.
// · version.json: the network alone. A cached one could name a release this phone can't get right now.
// · Supabase and everything off this site: never touched (the page queues answers itself while offline).
const CACHE = 'wk-m-v1';
const PAGE = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function same(u) {
  try {
    return new URL(u, self.location.href).origin === self.location.origin;
  } catch {
    return false;
  }
}
function timeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}
/** The code and style files a built page names (its script, what that needs at once, its styles). */
function filesOf(html) {
  return [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], PAGE).href);
}

/** Brings the cache up to the page the server has now. If one of the files it names doesn't come, the older page stays
 *  as it is. `loaded` = the files the open page runs on (also those from before this worker took control, on the first
 *  visit): they stay too, as far as they can still be had. */
async function refill(loaded) {
  const c = await caches.open(CACHE);
  const page = await timeout(fetch(PAGE, { cache: 'no-cache' }), 20000);
  const named = page.ok ? filesOf(await page.clone().text()) : [];
  if (!named.length) return; // not this page: an error, or somebody else's in between
  const keep = async (u) => (await c.match(u)) || c.add(u);
  await Promise.all([...named.map(keep), ...loaded.map((u) => keep(u).catch(() => undefined))]);
  await c.put(PAGE, page);
  const files = new Set([...named, ...loaded]);
  for (const k of await c.keys()) if (k.url.includes('/assets/') && !files.has(k.url) && !k.url.includes('book')) await c.delete(k);
}

// The page says which files it loaded, once it runs.
self.addEventListener('message', (e) => {
  const loaded = ((e.data && e.data.cache) || []).filter(same).map((u) => new URL(u, self.location.href).href);
  e.waitUntil(refill(loaded.filter((u) => u.includes('/assets/'))).catch(() => undefined));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !same(req.url)) return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/version.json')) return;
  if (url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          // 15 s for the answer to begin, not for the whole file: a big one may take its time.
          timeout(fetch(req), 15000).then((res) => {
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
  // Pages, icons, manifest. With nothing cached, keep waiting for the network.
  const page = req.mode === 'navigate';
  const key = url.origin + url.pathname;
  const net = fetch(req).then((res) => {
    if (res.ok && !page) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(key, copy));
    }
    return res;
  });
  const wait = page && !url.searchParams.has('v') ? 1000 : 6000;
  e.respondWith(timeout(net, wait).catch(() => caches.match(key).then((hit) => hit || net)));
});
