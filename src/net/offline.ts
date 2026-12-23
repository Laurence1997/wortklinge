// 电脑版离线 (1.0.100, Lucas 2026-12-13 选 A): the game is an installable app that opens and plays without network.
// · public/sw.js answers from the cache; this file fills it from dist/offline.json (every file the game may load, with a
//   content hash), in the page, a few files at a time, refetching only what changed. Done = 「可以离线玩了」.
// · 安装到电脑: Chrome's install prompt (beforeinstallprompt), shown as a button on the login and title pages.
// · 离线中: a small note at the top while there is no network or the cloud can't be reached.
// Saves stay in localStorage as before; src/net/cloud.ts decides when an offline save may go up (never over newer
// progress from somewhere else).

import { h } from '../ui/dom';
import { pxIcon } from '../ui/pixelIcons';

export const OFFLINE_CACHE = 'wk-pc-v1';
const META = '/__wk-offline-meta';
const READY = 'wk-offline-ready';

interface Entry {
  u: string;
  h: string;
  n: number;
}

export const offline = {
  /** idle → loading → ready (or error, retried at the next start or when the network comes back). */
  state: 'idle' as 'idle' | 'loading' | 'ready' | 'error' | 'off',
  done: 0,
  total: 0,
  bytes: 0,
  totalBytes: 0,
};
const hooks = new Set<() => void>();
const changed = () => hooks.forEach((f) => f());
export function onOffline(f: () => void): () => void {
  hooks.add(f);
  return () => hooks.delete(f);
}

/** No service workers on the dev server (vite serves sources, not the build). */
function supported(): boolean {
  return !import.meta.env.DEV && 'serviceWorker' in navigator && typeof caches !== 'undefined' && location.protocol.startsWith('http');
}

/** Was the offline pack complete for some version on this computer? (The cache still holds that version's files.) */
export function offlineReady(): boolean {
  try {
    return !!localStorage.getItem(READY);
  } catch {
    return false;
  }
}

/** The offline pack is about 100 MB (mostly music): only computers that asked for it get it, by installing the game
 *  (or opening the installed app) or with the 「只准备离线包」 button. Everyone else plays exactly as before. */
const WANT = 'wk-offline-want';
function wanted(): boolean {
  try {
    return installedApp() || !!localStorage.getItem(WANT) || offlineReady();
  } catch {
    return installedApp();
  }
}
export function wantOffline(): void {
  try {
    localStorage.setItem(WANT, '1');
  } catch {
    /* the pack still fills this time */
  }
  if (!supported()) return;
  // Ask Chrome not to clear the cache when the disk runs low (installed apps get this anyway).
  void navigator.storage?.persist?.().catch(() => undefined);
  void fill();
}

/** Start the worker, and fill the cache in the background where the pack is wanted. Safe to call more than once. */
let started = false;
export function startOffline(): void {
  if (started) return;
  started = true;
  if (!supported()) {
    offline.state = 'off';
    return;
  }
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  if (offlineReady()) offline.state = 'ready';
  if (wanted()) window.setTimeout(() => wantOffline(), 4000);
  window.addEventListener('online', () => wanted() && offline.state !== 'loading' && void fill());
}

let filling = false;
/** Automatic retries after a failed fill while online (a file that didn't come, a CDN still switching to a release). */
let retries = 0;
const MAX_RETRIES = 5;
async function fill(): Promise<void> {
  if (filling || !navigator.onLine) return;
  filling = true;
  try {
    const r = await fetch(`/offline.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const list = (await r.json()) as { v: string; files: Entry[] };
    const c = await caches.open(OFFLINE_CACHE);
    const metaHit = await c.match(META);
    const meta = ((metaHit ? await metaHit.json() : {}) as Record<string, string>) ?? {};
    const base = location.origin + '/';
    // The page ('' = /) goes in last, once all its files are there (see public/sw.js).
    const want = [...list.files, { u: '', h: list.v, n: 4000 }];
    const todo: Entry[] = [];
    for (const f of want) {
      const key = base + f.u;
      if (meta[key] === f.h && (await c.match(key))) continue;
      todo.push(f);
    }
    offline.total = want.length;
    offline.done = want.length - todo.length;
    offline.totalBytes = want.reduce((a, f) => a + f.n, 0);
    offline.bytes = offline.totalBytes - todo.reduce((a, f) => a + f.n, 0);
    if (todo.length) {
      offline.state = 'loading';
      changed();
    }
    let failed = 0;
    const bad: string[] = [];
    const next = async (): Promise<void> => {
      for (let f = todo.shift(); f; f = todo.shift()) {
        const key = base + f.u;
        try {
          const res = await fetch(`${key}?wkfill=${encodeURIComponent(f.h || '1')}`, { cache: 'reload' });
          if (!res.ok) throw new Error(String(res.status));
          await c.put(key, res);
          meta[key] = f.h;
          offline.bytes += f.n;
        } catch (e) {
          failed++;
          bad.push(`${f.u || '/'} (${(e as Error).message})`);
        }
        offline.done++;
        changed();
      }
    };
    const page = todo[todo.length - 1]?.u === '' ? todo.pop()! : null;
    await Promise.all([next(), next(), next(), next()]);
    if (page && !failed) {
      todo.push(page);
      await next();
    } else if (page) offline.done++;
    const writeMeta = () => c.put(META, new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }));
    if (failed) {
      // Keep what did arrive; the older version's files stay until this one is complete.
      await writeMeta();
      throw new Error(`${failed} files: ${bad.slice(0, 5).join(', ')}`);
    }
    // Files of older releases (hashed names this version no longer has, removed tracks) leave the cache.
    const keep = new Set(want.map((f) => base + f.u));
    for (const k of await c.keys()) {
      if (k.url.endsWith(META) || keep.has(k.url)) continue;
      await c.delete(k);
    }
    for (const k of Object.keys(meta)) if (!keep.has(k)) delete meta[k];
    await writeMeta();
    offline.state = 'ready';
    retries = 0;
    try {
      localStorage.setItem(READY, list.v);
    } catch {
      /* the flag only feeds the note */
    }
  } catch (e) {
    console.warn('[离线包] 没下载完', e);
    offline.state = navigator.onLine ? 'error' : offline.state === 'ready' || offlineReady() ? 'ready' : 'error';
    // Online: try again by itself (what arrived stays, only the rest is fetched). Offline: the 'online' event does it.
    if (navigator.onLine && retries < MAX_RETRIES) {
      retries++;
      window.setTimeout(() => void fill(), 15_000 * retries);
    }
  } finally {
    filling = false;
    changed();
  }
}

/** One line for the title / settings: how far the offline pack is. */
export function offlineLine(): string {
  const mb = (b: number) => `${Math.round(b / 1e6)} MB`;
  switch (offline.state) {
    case 'ready':
      return '✓ 可以离线玩了：没网也能打开，进度联网后自动同步。';
    case 'loading':
      return `正在下载离线包 ${offline.done}/${offline.total}（${mb(offline.bytes)} / ${mb(offline.totalBytes)}），下完前别断网…`;
    case 'error':
      if (!navigator.onLine) return '离线包没下载完（网络断了），联网后会接着下载。';
      return retries < MAX_RETRIES ? '离线包还差几个文件，马上自动重试（已下好的不用重下）。' : '离线包没下载完，请检查网络后刷新页面再试。';
    case 'off':
      return '';
    default:
      return offlineReady() ? '✓ 可以离线玩了' : wanted() ? '离线包准备中…' : '';
  }
}

// ---- 安装到电脑 -------------------------------------------------------------------------------------------------

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let installEv: InstallEvent | null = null;
/** Installed on this computer once (seen as the app, or Chrome said so): the browser tab then says where to open it
 *  instead of how to install. Chrome offering to install again (uninstalled since) wins over this note. */
const INSTALLED = 'wk-installed';
function markInstalled(): void {
  try {
    localStorage.setItem(INSTALLED, '1');
  } catch {
    /* only the hint text depends on it */
  }
}
function wasInstalled(): boolean {
  try {
    return !!localStorage.getItem(INSTALLED);
  } catch {
    return false;
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEv = e as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    installEv = null;
    markInstalled();
    wantOffline(); // installed from Chrome's own address-bar button too
    changed();
  });
}

/** Running as the installed app (its own window)? */
export function installedApp(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)').matches;
}

/** The install card for the login / title page (Lucas 12-13 「能优化下这个UI吗」: one tidy card, not loose text over
 *  the title art). The install button when Chrome offers it, one line on where the app opens and what it downloads,
 *  then one short status line. In the installed app: the status only. */
export function installRow(): HTMLElement {
  const el = h('div.install-row');
  const draw = () => {
    const line = offlineLine();
    if (installedApp()) {
      markInstalled();
      el.hidden = !line;
      el.replaceChildren(line ? h('p.ir-note' + (offline.state === 'ready' ? '.ir-ok' : ''), line) : '');
      return;
    }
    el.hidden = !supported();
    const top = h('div.ir-top');
    if (installEv) {
      top.append(
        h(
          'button.btn.small.ir-install',
          {
            type: 'button',
            onclick: async () => {
              const ev = installEv;
              if (!ev) return;
              await ev.prompt();
              const r = await ev.userChoice.catch(() => ({ outcome: 'dismissed' }));
              if (r.outcome === 'accepted') {
                markInstalled();
                wantOffline();
              }
              installEv = null;
              changed();
            },
          },
          pxIcon('install'),
          '安装到电脑',
        ),
      );
    }
    // Lucas 12-13 「这两者有什么区别吗？说的很笼统」: one clear action. The pack-only link shows only when Chrome offers
    // no install and the game was never installed here (another browser, a policy that blocks installing).
    // Where the app is found later. Mac: Spotlight works on every macOS (Launchpad is gone since macOS 26).
    // Two short lines, each a whole phrase, so no line ever breaks inside 「失语纪元」.
    const mac = /Mac/i.test(`${navigator.userAgent} ${navigator.platform}`);
    const open = mac ? '按 ⌘ 空格搜「失语纪元」打开' : '从开始菜单打开「失语纪元」';
    const hint = installEv
      ? [`装好后${open}`, '没网也能玩 · 要下载约 100 MB']
      : wasInstalled()
        ? [`已装好：以后${open}`] // 能不能断网由下面的状态行说（离线包可能还没下完）
        : ['想装成电脑软件：点 Chrome 地址栏右边的安装图标'];
    if (!installEv && !wasInstalled() && !wanted())
      top.append(h('button.ir-link', { type: 'button', onclick: () => (wantOffline(), changed()) }, '装不了？只让 Chrome 没网也能打开（约 100 MB）'));
    el.replaceChildren(
      installEv ? top : '',
      h('p.ir-note', ...hint.flatMap((t, i) => (i ? [h('br'), t] : [t]))),
      !installEv && top.childElementCount ? top : '',
      line ? h('p.ir-note.ir-status' + (offline.state === 'ready' ? '.ir-ok' : ''), line) : '',
    );
  };
  draw();
  const off = onOffline(() => (el.isConnected ? draw() : off()));
  return el;
}

// ---- 离线中 ------------------------------------------------------------------------------------------------------

let chip: HTMLElement | null = null;
/** The note at the top while offline. `down()` = the cloud can't be reached (offline start or a failed sync). */
export function watchOfflineChip(down: () => boolean): void {
  const draw = () => {
    const off = !navigator.onLine || down();
    if (!off) {
      if (chip) chip.hidden = true;
      return;
    }
    chip ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'offline-chip' }));
    chip.hidden = false;
    chip.textContent = '离线中 · 进度先存在这台电脑，联网后自动同步';
    chip.title = 'AI、聊天、排行榜和跟读要联网';
  };
  draw();
  window.addEventListener('online', draw);
  window.addEventListener('offline', draw);
  window.setInterval(draw, 5000);
}

/** Is there network right now? (navigator.onLine is false only when the computer has no network at all.) */
export function netDown(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}
