// 全服聊天 + 「当前在线 N 人」 (Lucas 2026-11-25). One Supabase Realtime channel: presence for the count, broadcast
// for chat. Nothing is stored: a message only reaches who is online now. Logged-in players with a nickname only;
// they show as nickname + level, never the email. 隐身 (settings.hideBoard): you can read, you are not counted.
// 暂定: 2 s between messages, 120 characters. 屏蔽 hides a nickname on this computer only; 举报 adds a row to
// chat_reports (migration 0007, PRD「登录」 2026-11-28). Before fully open sign-up, move to a private channel.

import type { RealtimeChannel } from '@supabase/supabase-js';
import { cloud, sb } from './cloud';

export const CHAT = { gapMs: 2000, maxLen: 120, keep: 100 };

export interface ChatMsg {
  nick: string;
  level: number;
  text: string;
  t: number;
  me?: boolean;
  /** 冒险者 (AI): shown with an AI tag, never a real player. */
  ai?: boolean;
  /** An unprompted adventurer line (for the 30-minute gap shared by everyone online). */
  pro?: boolean;
  /** A local hint for this player only (never sent, never seen by hooks or the AI). */
  sys?: boolean;
}

export const social = {
  online: 0,
  msgs: [] as ChatMsg[],
  /** Messages seen since joining (for the unread count). */
  total: 0,
  ready: false,
  listeners: new Set<() => void>(),
};

let ch: RealtimeChannel | null = null;
/** Called for every message that arrives or is sent (冒险者 replies hang here). */
const hooks = new Set<(m: ChatMsg) => void>();
export function onChatMsg(f: (m: ChatMsg) => void): void {
  hooks.add(f);
}
export const joinedAt = { t: Date.now() };

/** The online player who speaks for the adventurers (lowest id), so only one client posts their lines. */
export function isChatLeader(): boolean {
  const uid = cloud.session?.user.id;
  if (!ch || !uid) return false;
  const keys = Object.keys(ch.presenceState()).sort();
  return keys.length > 0 && keys[0] === uid;
}

/** Post an adventurer's line (AI tag) to everyone, this client included. */
export async function sendAiLine(nick: string, text: string, pro = false): Promise<void> {
  if (!ch || !social.ready) return;
  const m: ChatMsg = { nick, level: 0, text: text.slice(0, 300), t: Date.now(), ai: true, ...(pro ? { pro: true } : {}) };
  await ch.send({ type: 'broadcast', event: 'chat', payload: m });
  addMsg(m);
  for (const f of hooks) f(m);
}
/** Show a hint line in this player's chat only (not broadcast, runs no hooks). */
export function localNote(text: string): void {
  addMsg({ nick: '', level: 0, text, t: Date.now(), sys: true });
}
let lastSent = 0;
let meta: () => { level: number; hidden: boolean } = () => ({ level: 1, hidden: false });
const emit = () => social.listeners.forEach((f) => f());

export function onSocial(f: () => void): () => void {
  social.listeners.add(f);
  return () => social.listeners.delete(f);
}

/** 排行榜在线标记 (Lucas 2026-12-03): nicknames in the world channel now (隐身 players are not in it). Null when the
 *  channel is not joined, so the board can show everyone plain instead of everyone offline. */
export function onlineNicks(): Set<string> | null {
  if (!ch) return null;
  const out = new Set<string>();
  for (const m of liveEntries()) if (m.nick) out.add(m.nick.toLowerCase());
  return out;
}

/** Nicknames counted in 「当前在线 N 人」, as typed (1.0.26: the count's hover). */
export function onlineNames(): string[] {
  if (!ch) return [];
  return liveEntries().map((m) => m.nick || '（没有昵称）');
}

type PMeta = { nick?: string; on?: number };
/** Presence entries that count as online (a client with the idle rule, active now). */
function liveEntries(): PMeta[] {
  if (!ch) return [];
  return Object.values(ch.presenceState() as Record<string, PMeta[]>)
    .map((metas) => metas.find((x) => x.on === 1))
    .filter((x): x is PMeta => !!x);
}

function countOnline(): number {
  return liveEntries().length;
}

/** Join the world channel (once logged in). `who` reads your level and 隐身 at each presence update.
 *  The channel drops when the login token runs out, the network blips or the tab sleeps; it then rejoins by itself
 *  (3 s, doubling up to 60 s, at once when the tab comes back), so 「当前在线 N 人」 doesn't vanish for good (Lucas 11-28). */
export function joinWorld(who: typeof meta): void {
  meta = who;
  if (joined || !cloud.session?.user.id) return;
  joined = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !social.ready) reconnect(0);
    checkActive();
  });
  // 在线 = 最近有操作 (1.0.27, Lucas 12-03): a tab left open in the background or idle stops counting as online.
  for (const ev of ['keydown', 'mousedown', 'mousemove', 'touchstart']) window.addEventListener(ev, () => {
    lastInput = Date.now();
    if (!activeNow) checkActive();
  }, { passive: true });
  window.setInterval(checkActive, 30_000);
  void connect();
}
let joined = false;
/** 在线 = 最近有操作: the page is visible and had mouse / keyboard input in the last ONLINE_IDLE ms. */
export const ONLINE_IDLE = 5 * 60_000;
let lastInput = Date.now();
let activeNow = true;
function isActive(): boolean {
  return document.visibilityState === 'visible' && Date.now() - lastInput < ONLINE_IDLE;
}
function checkActive(): void {
  const a = isActive();
  if (a === activeNow) return;
  activeNow = a;
  void track();
}
let gen = 0;
let retryMs = 3000;
let retryTimer = 0;

async function connect(): Promise<void> {
  const uid = cloud.session?.user.id;
  if (!uid) return;
  const my = ++gen;
  try {
    await sb.realtime.setAuth(); // the current (refreshed) login token, not the one from when the page loaded
  } catch {
    /* offline: the join below fails and retries */
  }
  if (my !== gen) return;
  const c = sb.channel('world', { config: { presence: { key: uid }, broadcast: { self: false } } });
  ch = c;
  c.on('presence', { event: 'sync' }, () => {
    if (my !== gen) return;
    social.online = countOnline();
    emit();
  });
  c.on('broadcast', { event: 'chat' }, ({ payload }) => {
    if (my !== gen) return;
    const m = payload as ChatMsg;
    if (typeof m?.text !== 'string' || typeof m.nick !== 'string') return;
    const msg: ChatMsg = { nick: m.nick.slice(0, 16), level: Number(m.level) || 1, text: m.text.slice(0, m.ai ? 300 : CHAT.maxLen), t: Date.now(), ...(m.ai ? { ai: true } : {}), ...(m.pro ? { pro: true } : {}) };
    addMsg(msg);
    for (const f of hooks) f(msg);
  });
  c.subscribe((status) => {
    if (my !== gen) return;
    social.ready = status === 'SUBSCRIBED';
    if (social.ready) {
      retryMs = 3000;
      void track();
    } else {
      reconnect(retryMs);
      retryMs = Math.min(retryMs * 2, 60000);
    }
    emit();
  });
}

function reconnect(delay: number): void {
  window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => {
    const old = ch;
    gen += 1; // callbacks of the old channel (its CLOSED included) are ignored from here on
    ch = null;
    social.ready = false;
    if (old) void sb.removeChannel(old);
    void connect();
  }, delay);
}

/** Has the game tried to join chat (so a blank count means "connecting", not "logged out")? */
export function chatJoined(): boolean {
  return joined;
}

/** Re-announce presence (level change, 隐身 switched). */
export async function track(): Promise<void> {
  if (!ch || !social.ready) return;
  const m = meta();
  // 隐身 or idle: out of the presence list (chat still arrives). `on` marks a client that knows the idle rule, so an
  // old tab left open from before 1.0.27 does not count either.
  if (m.hidden || !activeNow) await ch.untrack();
  else await ch.track({ nick: cloud.profile?.nickname ?? '', level: m.level, on: 1 });
  social.online = countOnline();
  emit();
}

const BLOCK_KEY = 'wk-chat-blocked';
function loadBlocked(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(BLOCK_KEY) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}
/** Nicknames this player hid (stored on this computer only). */
export const blocked = loadBlocked();
export function blockNick(nick: string): void {
  blocked.add(nick);
  try {
    localStorage.setItem(BLOCK_KEY, JSON.stringify([...blocked]));
  } catch {
    /* private window: the block lasts until reload */
  }
  social.msgs = social.msgs.filter((m) => m.ai || m.sys || m.me || !blocked.has(m.nick));
  emit();
}
export function unblockAll(): void {
  blocked.clear();
  try {
    localStorage.removeItem(BLOCK_KEY);
  } catch {
    /* ignore */
  }
  emit();
}

/** Report a chat line to the developer. Returns why not, or null when sent. */
export async function reportChat(m: ChatMsg): Promise<string | null> {
  if (!cloud.session) return '请先登录';
  const { error } = await sb.from('chat_reports').insert({ nick: m.nick.slice(0, 40), text: m.text.slice(0, 400), msg_at: new Date(m.t).toISOString() });
  return error ? '举报没发出去，稍后再试。' : null;
}

function addMsg(m: ChatMsg): void {
  if (!m.ai && !m.sys && !m.me && blocked.has(m.nick)) return;
  social.msgs.push(m);
  social.total += 1;
  if (social.msgs.length > CHAT.keep) social.msgs.splice(0, social.msgs.length - CHAT.keep);
  emit();
}

/** Send one chat line. Returns why not, or null when sent. */
export async function sendChat(raw: string): Promise<string | null> {
  const text = raw.trim().slice(0, CHAT.maxLen);
  if (!text) return '';
  const nick = cloud.profile?.nickname;
  if (!navigator.onLine || (!cloud.session && cloud.status === 'offline')) return '现在没联网，联网后才能聊天。';
  if (!cloud.session || !nick) return '登录并起好昵称后才能聊天。';
  if (!ch || !social.ready) return '聊天还没连上，稍等一下。';
  if (Date.now() - lastSent < CHAT.gapMs) return '说慢一点。';
  lastSent = Date.now();
  const m: ChatMsg = { nick, level: meta().level, text, t: Date.now() };
  const r = await ch.send({ type: 'broadcast', event: 'chat', payload: m });
  if (r !== 'ok') return '没发出去，网络不太好。';
  const mine = { ...m, me: true };
  addMsg(mine);
  for (const f of hooks) f(mine);
  return null;
}
