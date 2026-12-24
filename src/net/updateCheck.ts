// 新版本自动刷新 (1.0.30, Lucas 2026-12-03 方案 1): an open page polls /version.json (written at build time from
// src/version.ts) every 5 minutes and when it comes back to the front. On a new version it shows a banner that stays,
// waits for a safe moment (the game: no fight, dialog or typing for ~3 s; the phone page: back on its home screen),
// saves, and reloads. The banner's button reloads at once. A tab taken over by a newer tab never reloads by itself.
// If the page is still the old version after such a reload (a stale cache), it stops reloading by itself and asks
// for a manual refresh, so it cannot loop.

import { savesBlocked } from '../core/state';

export const UPDATE = { every: 5 * 60_000, firstAfter: 30_000, tick: 1000, calm: 3000, retryAfter: 10 * 60_000 };
const TRIED = 'wk-update-tried';

export interface WatchOpts {
  current: string;
  /** Is now a moment to reload without losing anything? */
  safe: () => boolean;
  /** Save before reloading (local and cloud). Errors are ignored. */
  save: () => void | Promise<void>;
  /** Shown when a new version is found: when the reload will happen. */
  when: string;
  /** Shown when such a reload came back as the old page: what to do (default: the computer's shortcut). */
  again?: string;
}

/** Is the user typing in a box (chat, an answer, a form)? */
export function typing(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

/** Remote version string, or null when it can't be read. */
export async function remoteVersion(): Promise<string | null> {
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = (await r.json()) as { v?: unknown };
    return typeof j.v === 'string' && j.v ? j.v : null;
  } catch {
    return null;
  }
}

/** Did this tab already reload for `v` lately and still come back old? */
export function triedRecently(v: string, at = Date.now()): boolean {
  try {
    const t = JSON.parse(sessionStorage.getItem(TRIED) ?? 'null') as { v: string; at: number } | null;
    return !!t && t.v === v && at - t.at < UPDATE.retryAfter;
  } catch {
    return false;
  }
}

function markTried(v: string): void {
  try {
    sessionStorage.setItem(TRIED, JSON.stringify({ v, at: Date.now() }));
  } catch {
    /* storage blocked: no loop guard, the reload still goes */
  }
}

/** Drop the ?v= the reload added, so the address stays clean. */
function cleanUrl(): void {
  const u = new URL(location.href);
  if (!u.searchParams.has('v')) return;
  u.searchParams.delete('v');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

let banner: HTMLElement | null = null;
function showBanner(text: string, onNow: (() => void) | null): void {
  banner ??= document.body.appendChild(document.createElement('div'));
  banner.className = 'update-banner';
  banner.replaceChildren(document.createTextNode(text));
  if (onNow) {
    const b = document.createElement('button');
    b.className = 'btn small';
    b.textContent = '现在刷新';
    b.onclick = onNow;
    banner.append(b);
  }
}

export function watchVersion(o: WatchOpts): void {
  cleanUrl();
  let found: string | null = null;
  let going = false;
  let calmSince = 0;

  const reload = async (v: string) => {
    if (going) return;
    going = true;
    showBanner(`正在存档并更新到 v${v}…`, null);
    try {
      await o.save();
    } catch {
      /* the local save is written synchronously before any await; a failed cloud push is retried after the reload */
    }
    markTried(v);
    // A query the CDN has not cached, so the reload gets the new page even within its cache time.
    const u = new URL(location.href);
    u.searchParams.set('v', v);
    location.replace(u.toString());
  };

  const check = async () => {
    if (found) return;
    const v = await remoteVersion();
    if (!v || v === o.current || found) return;
    found = v;
    if (savesBlocked()) return; // taken over by a newer tab: its cover already offers the reload
    if (triedRecently(v)) {
      showBanner(`有新版本 v${v}，${o.again ?? '但浏览器还在用旧缓存。请按 Ctrl+Shift+R（Mac：Cmd+Shift+R）刷新。'}`, () => void reload(v));
      found = `${v}#manual`;
      return;
    }
    showBanner(`有新版本 v${v}：${o.when}自动存档并刷新。`, () => void reload(v));
  };

  window.setTimeout(() => void check(), UPDATE.firstAfter);
  window.setInterval(() => void check(), UPDATE.every);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void check());
  window.setInterval(() => {
    if (!found || found.endsWith('#manual') || going || savesBlocked()) return;
    if (!o.safe() || typing()) return void (calmSince = 0);
    calmSince ||= Date.now();
    if (Date.now() - calmSince >= UPDATE.calm) void reload(found);
  }, UPDATE.tick);
}

/** 电脑版离线 (1.0.100): the network is back after an offline start. Reload at a safe moment (same rule as an update),
 *  so the fresh start compares this computer's progress with the cloud before anything goes up. At most once every
 *  5 minutes by itself; after that the banner's button does it. */
const RECONNECT = 'wk-reconnect-at';
/** Did this tab reload within the last `ms` because the network was back? */
export function justReconnected(ms = 60_000): boolean {
  try {
    return Date.now() - Number(sessionStorage.getItem(RECONNECT) ?? 0) < ms;
  } catch {
    return false; // storage blocked: no loop guard
  }
}
export function reloadWhenCalm(o: Omit<WatchOpts, 'current'> & { calm?: number }): void {
  const recent = justReconnected(5 * 60_000);
  let going = false;
  const go = async () => {
    if (going) return;
    going = true;
    showBanner('已联网：正在存档并同步…', null);
    try {
      await o.save();
    } catch {
      /* the local save is already written */
    }
    try {
      sessionStorage.setItem(RECONNECT, String(Date.now()));
    } catch {
      /* ignore */
    }
    location.reload();
  };
  if (recent) return showBanner('已联网，但还没同步上。点「现在刷新」再试一次。', () => void go());
  showBanner(`已联网：${o.when}自动存档并同步。`, () => void go());
  let calmSince = 0;
  const t = window.setInterval(() => {
    if (going || savesBlocked()) return window.clearInterval(t);
    if (!o.safe() || typing()) return void (calmSince = 0);
    calmSince ||= Date.now();
    if (Date.now() - calmSince >= (o.calm ?? UPDATE.calm)) void go();
  }, UPDATE.tick);
}
