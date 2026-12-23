// 换账号 (1.0.107): this browser has one save slot. When another account logs in here, the slot may still hold progress
// its owner never got to upload (played offline, or the last upload failed). It used to be overwritten by the new
// account's save. Now it is put aside for its owner, together with the note of what that account last agreed with the
// cloud on, and comes back when the owner logs in here again; the usual comparison with the cloud then decides
// (net/cloud.ts syncOnBoot: both sides moved on → the player picks).

import { load, migrate, saveRaw, slotRaw, type GameState } from '../core/state';
import { readSeen, writeSeen, type Seen } from './cloud';

const KEPT = 'wortklinge.kept.';
// localStorage holds about 5 MB; when it is full the copy goes to the browser's cache.
const CACHE = 'wk-backup';
const cacheKey = (uid: string) => `/__wk-backup/kept-${uid}`;

interface Kept {
  save: Partial<GameState>;
  seen: Seen | null;
}

async function readKept(uid: string): Promise<Kept | null> {
  try {
    let text = localStorage.getItem(KEPT + uid);
    if (!text && typeof caches !== 'undefined') text = (await (await caches.match(cacheKey(uid), { cacheName: CACHE }))?.text()) ?? null;
    const v = JSON.parse(text ?? 'null') as Kept | null;
    return v?.save ? v : null;
  } catch {
    return null;
  }
}

async function keep(uid: string, k: Kept): Promise<void> {
  const text = JSON.stringify(k);
  try {
    localStorage.setItem(KEPT + uid, text);
    return;
  } catch {
    /* full */
  }
  try {
    await (await caches.open(CACHE)).put(cacheKey(uid), new Response(text));
  } catch {
    /* no room anywhere */
  }
}

async function dropKept(uid: string): Promise<void> {
  try {
    localStorage.removeItem(KEPT + uid);
    if (typeof caches !== 'undefined' && (await caches.has(CACHE))) await (await caches.open(CACHE)).delete(cacheKey(uid));
  } catch {
    /* a copy left behind is only used when it is newer than the slot */
  }
}

/** The local save of the account logging in, read before anything is written to the slot. Another account's progress
 *  there is put aside first (unless the cloud has it), and this account's own copy comes back if one was put aside. */
export async function takeLocal(uid: string): Promise<GameState | null> {
  const slot = slotRaw();
  const theirs = slot?.owner && slot.owner !== uid ? slot.owner : null;
  if (slot && theirs) {
    const seen = readSeen(theirs);
    const at = slot.savedAt ?? 0;
    const had = await readKept(theirs);
    if (seen?.saved !== at && (had?.save.savedAt ?? -1) !== at) await keep(theirs, { save: slot, seen });
  }
  const mine = theirs ? null : load();
  const kept = await readKept(uid);
  if (!kept) return mine;
  let back: GameState | null = null;
  try {
    back = migrate(kept.save);
  } catch {
    back = null;
  }
  if (!back) return mine; // can't be read: leave it where it is
  if (mine && (mine.savedAt ?? 0) >= (back.savedAt ?? 0)) {
    await dropKept(uid);
    return mine;
  }
  back.owner = uid;
  if (saveRaw(back)) {
    if (kept.seen) writeSeen(kept.seen);
    await dropKept(uid);
  }
  return back;
}
