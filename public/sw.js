// 电脑版离线 (1.0.100, Lucas 2026-12-13 选 A): the game opens and plays without network once its offline pack is in place.
// The page itself fills the cache (src/net/offline.ts, from dist/offline.json); this worker only answers from it.
// · Pages (navigations), version.json, offline.json: network first, the cached copy when there is no network, so a new
//   release still arrives at once and 新版本自动刷新 (1.0.30) keeps working. Offline, version.json is the cached one
//   too, which names the cached version: no update banner.
// · How long the network gets: 6 s, a page 1 s (1.0.112). Wi-Fi without internet answers nothing at all, and the player
//   looked at an empty window for all of it. The cached page is complete; a release it misses on a slow line comes with
//   the update check. A reload for a release (?v=) gets the 6 s, or it would come back as the old page.
// · Everything else of this site (/assets/* with hashed names, music, sfx, art, fonts): cache first, network otherwise.
// · Supabase and every other site: never touched (the game says by itself what needs network).
// The phone page /m/ has its own worker (m/sw.js); its narrower scope wins for its pages.
const CACHE = 'wk-pc-v1';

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

const FRESH = /\/(version|offline)\.json$/;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !same(req.url)) return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/m/') || url.pathname.startsWith('/stats/')) return;
  if (url.searchParams.has('wkfill')) return; // the page filling the cache: straight to the network
  const key = url.origin + url.pathname;
  if (req.mode === 'navigate' || FRESH.test(url.pathname)) {
    // The cached page is written by the page itself, only once every file of its version is in the cache, so an
    // offline start never gets a page whose code is missing.
    // On a slow network with nothing cached, keep waiting for the network (a player who never prepared the offline
    // pack must see no change); offline, the browser's own error.
    const net = fetch(req);
    const wait = req.mode === 'navigate' && !url.searchParams.has('v') ? 1000 : 6000;
    e.respondWith(timeout(net, wait).catch(() => caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || net)));
    return;
  }
  e.respondWith(
    caches
      .open(CACHE)
      .then((c) => c.match(key))
      .then((hit) => hit || fetch(req)),
  );
});
