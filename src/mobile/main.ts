// 手机复习页 /m (Lucas 2026-11-28 选方案 1, 游戏设计 三「手机复习页」): the bonfire's 抽查和复习 on a phone, plus an own
// sentence graded by the AI for due 语境复习 words. It reads the cloud save and NEVER writes it (no save(), no push()):
// every answer is one row in review_log, which the game on the computer folds into the save. Its own rows that the
// computer has not folded yet are laid over the save here with the same rules, so a word never comes twice.

import './mobile.css';
import { CAMP } from '../core/campCheck';
import { bothArticles, pluralsOf } from '../core/bothRight';
import { gradeQuestion, reviewQuestion, type Battle, type Question } from '../core/combat';
import { typoOk } from '../core/cut';
import { nearGoals } from '../core/goals';
import { REMIND_HOURS, reminderIcs } from './reminder';
import { gradeCompose } from '../core/aiPractice';
import { composeTask } from '../core/composeTask';
import { applyReviewEvent, foldReviews, mobileSeq, phoneKind, phoneOpenWords, pickPhoneRound, SET_MARK, type ReviewEvent, type ReviewResult } from '../core/mobileReview';
import { isPlaced } from '../core/placement';
import { gapZh } from '../core/srs';
import { dayKey, LEXICON, migrate, now, todayLog, type GameState } from '../core/state';
import { emberProgress, inbox, nextLetter, POST, postOpen } from '../core/post';
import { studyTotals } from '../core/studyLog';
import { AI_TUTOR, aiGrade, knownWords } from '../net/aiTutor';
import { gradeLines } from '../core/aiVerdict';
import { bootReach, cloud, flushPlay, initCloud, limit, loadProfile, loginBack, notePlayMinute, onAnswer, sb, serverReachable, signOut, storedUid } from '../net/cloud';
import { AHEAD, notArrived, sendQueue, type Pending } from '../net/phoneQueue';
import { addReview, answersFrom, reviewsSince } from '../net/reviewLog';
import { loginView } from '../ui/account';
import { clear, h, umlautButtons } from '../ui/dom';
import { fullForm, hasArticleQuestion, WORD_BY_ID, zhWithPos } from '../data/words';
import { ENTRY_DEFS as BOOK_DEFS } from '../data/rulesBookDefs';
import { DRILL, exampleOf, gradeDictation, gradeVowels, pickDrill, pickPreview, previewGuess, vowelMask } from '../core/wordDrill';
import { speechAvailable } from '../game/audio';
import { VERSION } from '../version';
import { watchVersion } from '../net/updateCheck';

const app = document.getElementById('m-app')!;
const rng = Math.random;

// ---- answers not yet in review_log (offline): kept on the phone and sent later --------------------------------
const QKEY = 'wk-m-queue';
// ---- 没网也能打开 (1.0.49, Lucas 2026-12-04 选 8; 1.0.113, Lucas 2026-12-24「修手机」) ------------------------------
// The last account and save read online are kept on the phone (account id + nickname in localStorage, the save in the
// Cache API: it can be a few MB). When the server gives no answer the page opens on that copy; answers go to the queue
// as before, and once the server answers `catchUp` puts the fresh save in its place.
const LKEY = 'wk-m-last';
/** The progress on the screen is that copy. */
let offline = false;
/** The server gave no answer the last time. (`navigator.onLine` can't tell: a phone with a signal but no internet counts
 *  as online.) */
let cut = false;
function lastAccount(): { uid: string; nick: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LKEY) ?? 'null');
    return v && typeof v.uid === 'string' ? v : null;
  } catch {
    return null;
  }
}
function uidNow(): string {
  return cloud.session?.user.id ?? (offline ? lastAccount()?.uid ?? '' : '');
}
/** This account's nickname (without the server: as it was the last time), or the address it logs in with. */
function nickNow(): string {
  const last = lastAccount();
  return cloud.profile?.nickname || (last?.uid === uidNow() && last.nick) || cloud.session?.user.email || '';
}
const SAVE_URL = '/m/__last-save';
async function keepSave(raw: unknown, rows: ReviewEvent[]): Promise<void> {
  try {
    localStorage.setItem(LKEY, JSON.stringify({ uid: cloud.session!.user.id, nick: nickNow() }));
    const c = await caches.open('wk-m-data');
    await c.put(SAVE_URL, new Response(JSON.stringify({ uid: cloud.session!.user.id, raw, rows })));
  } catch {
    /* no cache: the page just needs network next time */
  }
}
interface Kept {
  uid: string;
  raw: unknown;
  rows: ReviewEvent[];
}
async function lastSave(): Promise<Kept | null> {
  try {
    const hit = await (await caches.open('wk-m-data')).match(SAVE_URL);
    const v = hit ? await hit.json() : null;
    return v && v.uid === lastAccount()?.uid ? v : null;
  } catch {
    return null;
  }
}
function queueFor(): string {
  return `${QKEY}:${uidNow()}`;
}
function readQueue(): Pending[] {
  try {
    const v = JSON.parse(localStorage.getItem(queueFor()) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeQueue(q: Pending[]): void {
  try {
    localStorage.setItem(queueFor(), JSON.stringify(q));
  } catch {
    /* storage blocked: the answer still went out if online */
  }
}
// Words already written in an own sentence here (this phone only): they come after words never written.
const CKEY = 'wk-m-composed';
function composedSet(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(`${CKEY}:${uidNow()}`) ?? '[]');
    return new Set(Array.isArray(v) ? v : []);
  } catch {
    return new Set();
  }
}
function markComposed(id: string): void {
  try {
    const set = composedSet();
    set.add(id);
    localStorage.setItem(`${CKEY}:${uidNow()}`, JSON.stringify([...set].slice(-3000)));
  } catch {
    /* storage blocked */
  }
}

let flushing: Promise<void> | null = null;
/** An answer waiting here may have arrived all the same, its reply lost on the way (or the page closed before it came):
 *  the server is asked what it has before it goes up again. Also the first time on this page. */
let unsure = true;
async function sendAnswers(): Promise<void> {
  const waiting = readQueue();
  if (!waiting.length) return;
  const there = unsure ? await answersFrom(Math.min(...waiting.map((p) => p.at)) - AHEAD) : [];
  if (!there) return void (cut = true);
  const left = () => notArrived(readQueue(), there);
  writeQueue(left());
  const sent = await sendQueue({ read: left, write: writeQueue }, (p) => addReview(p.word, p.result, p.at));
  unsure = cut = left().length > 0;
  // 1.0.49: minutes studied offline are credited by the server from these answers' times (SQL 0014; before it runs
  // the call just fails).
  if (sent) void Promise.resolve(sb.rpc('play_offline')).catch(() => undefined);
}
function flushQueue(): Promise<void> {
  drawSync();
  return (flushing ??= sendAnswers().finally(() => {
    flushing = null;
    drawSync();
  }));
}

// ---- state ------------------------------------------------------------------------------------------------------
let s: GameState | null = null;
const syncLine = h('p.m-sync');
function drawSync(): void {
  const n = readQueue().length;
  syncLine.textContent = offline && cut
    ? `现在连不上网，用的是上次联网时的进度${n ? `；有 ${n} 题存在手机上，联网后会自动补传` : ''}。`
    : n
      ? `有 ${n} 题还没传上去（没网），联网后会自动补传。`
      : '答过的题都已经传上去了，电脑上的游戏几分钟内会并入。';
}

/** Build the page's state from a save and the phone rows the computer has not folded yet. */
function buildState(raw: { lexicon?: number } | undefined, rows: ReviewEvent[]): string | GameState {
  if (!raw) return '这个账号还没有云存档。请先在电脑上开始游戏，学过的词才会出现在这里。';
  if ((raw.lexicon ?? 0) < LEXICON) return '云存档还是旧格式。请先在电脑上打开一次游戏。';
  let st: GameState | null = null;
  try {
    st = migrate(raw);
  } catch {
    st = null;
  }
  if (!st) return '云存档读不了。这里不会改动它，请在电脑上打开游戏看看。';
  foldReviews(st, rows);
  return st;
}

/** Go on with this save: the answers still on this phone are laid over it. A string = why it can't be used. */
function take(raw: unknown, rows: ReviewEvent[]): string | null {
  const st = buildState(raw as { lexicon?: number } | undefined, rows);
  if (typeof st === 'string') return st;
  writeQueue(notArrived(readQueue(), rows));
  // Same rules, ids after everything the server has.
  const top = Math.max(mobileSeq(st), ...rows.map((r) => r.id));
  readQueue().forEach((p, i) => applyReviewEvent(st, { id: top + 1 + i, ...p }));
  s = st;
  return null;
}

/** The save and the answers the computer has not folded yet, as the server has them now. A string = why they can't be
 *  used; null = no answer within `ms`. */
async function readCloud(ms: number): Promise<{ raw: unknown; rows: ReviewEvent[] } | string | null> {
  const id = cloud.session?.user.id;
  if (!id) return null;
  try {
    const { data, error } = await sb.from('saves').select('data').eq('user_id', id).abortSignal(limit(ms)).maybeSingle();
    if (error) return null;
    const raw = (data as { data?: { lexicon?: number } } | null)?.data;
    const st = buildState(raw, []);
    if (typeof st === 'string') return st;
    const rows = await reviewsSince(mobileSeq(st));
    if (!rows) return null;
    void keepSave(raw, rows);
    return { raw, rows };
  } catch {
    return null;
  }
}

/** No progress to show, and why. `waiting`: only the server is missing, so the page goes on by itself once it answers. */
function stuck(why: string, waiting = false): void {
  offline = false;
  clear(app).append(header(), h(waiting ? 'main#m-blank.m-main' : 'main.m-main', h('div.m-card.m-no', why), h('button.m-btn', { onclick: () => location.reload() }, '刷新')));
}

/** Once the server answers again: the login if it had run out, the answers kept here, and on the home screen the fresh
 *  save in place of the copy (in a round it waits: the round goes on with the save it began with). Asked every 10 s
 *  while anything waits, and at once when the phone is picked up or gets network. */
let catching = false;
/** Answers given on this page so far: a save read while one came in is a step behind, and is read again. */
let given = 0;
async function catchUp(answered = false): Promise<void> {
  if (catching || document.visibilityState === 'hidden' || !navigator.onLine) return;
  const at = (id: string) => !!document.getElementById(id);
  if (!offline && !at('m-blank') && !readQueue().length) return;
  catching = true;
  try {
    if (cut && !answered && !(await serverReachable())) return;
    if (!cloud.session) {
      const login = await loginBack(uidNow() || storedUid() || '');
      if (login === 'out' && atHome) location.reload(); // turned down: the login page
      if (login !== 'in') return;
    }
    cut = false;
    await flushQueue();
    const wanted = () => at('m-blank') || (offline && at('m-home') && !document.activeElement?.matches('select, [type=time]')); // not while the reminder's time is being picked
    if (cut || !wanted()) return;
    const n = given;
    const [got] = await Promise.all([readCloud(30_000), cloud.profileKnown ? undefined : loadProfile()]);
    if (!got) return void (cut = true);
    if (!wanted() || given !== n) return; // a round has begun meanwhile
    const why = typeof got === 'string' ? got : take(got.raw, got.rows);
    if (why) return stuck(why);
    offline = false;
    // Only the numbers change: what was opened on the page stays open, and the page doesn't jump.
    const opened = [...app.querySelectorAll('details')].map((d) => d.open);
    const y = window.scrollY;
    home(homeNote);
    app.querySelectorAll('details').forEach((d, i) => (d.open = !!opened[i]));
    window.scrollTo(0, y);
  } catch {
    cut = true;
  } finally {
    catching = false;
    drawSync();
  }
}

// ---- 朗读 (Lucas 2026-11-29「手机版没声音吗」): the phone's own German voice reads the whole sentence after each answer ----
const TKEY = 'wk-m-tts';
function ttsOn(): boolean {
  try {
    return localStorage.getItem(TKEY) !== '0';
  } catch {
    return true;
  }
}
function setTts(on: boolean): void {
  try {
    localStorage.setItem(TKEY, on ? '1' : '0');
  } catch {
    /* storage blocked */
  }
}
let voiceNote = '';
function setVoiceNote(t: string): void {
  voiceNote = t;
  const el = document.getElementById('m-voice-note');
  if (el) el.textContent = voiceNote;
}
// iPhone (Lucas 11-29「说手机没有自带语音」): the voice list loads late or stays empty, and speech must start inside
// the tap itself. So this page speaks at once, with a German voice when the list has one and otherwise just
// lang de-DE (the phone picks its own German voice); it only complains when nothing started within 3 s.
let voice: SpeechSynthesisVoice | null = null;
function pickVoice(): void {
  if (!speechAvailable()) return;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'de-DE' && v.localService) ?? vs.find((v) => v.lang === 'de-DE') ?? vs.find((v) => v.lang.toLowerCase().startsWith('de')) ?? null;
}
if (speechAvailable()) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}
let current: SpeechSynthesisUtterance | null = null;
/** `then` (1.0.54): read after this line ends, e.g. 新词预习's example after the word. */
function speakNow(text: string, then?: string): void {
  if (!speechAvailable() || !text) return;
  try {
    if (!voice) pickVoice();
    // The list has voices but no German one: the phone would read German with a Chinese voice. Say how to add one.
    if (!voice && speechSynthesis.getVoices().length) return setVoiceNote(noVoiceText());
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    current = u; // keep a reference: some browsers drop the sound of a collected utterance
    u.lang = voice?.lang || 'de-DE';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    let started = false;
    u.onstart = () => {
      started = true;
      if (voiceNote) setVoiceNote('');
    };
    u.onend = () => {
      if (current !== u) return; // cut off by a newer line
      current = null;
      if (then) window.setTimeout(() => !current && !speechSynthesis.speaking && speakNow(then), 350);
    };
    speechSynthesis.speak(u);
    window.setTimeout(() => {
      if (!started && current === u)
        setVoiceNote(voice ? '朗读没有出声：请检查手机是否开了静音、音量是否打开，再点 🔊 试试。' : noVoiceText());
    }, 3000);
  } catch {
    /* speech is a bonus */
  }
}
function noVoiceText(): string {
  return /Android/i.test(navigator.userAgent) ? '朗读没有出声，可能是手机没有德语语音。安卓（小米等）：用 Chrome 打开本页；在 设置 → 搜「文字转语音」→ 首选引擎选「Google 语音服务」→ 语言选德语并下载语音数据。也请确认没开静音。' : '朗读没有出声，可能是手机没有德语语音。iPhone：设置 → 辅助功能 → 朗读内容 → 声音 → 德语，下载一个（如 Anna）；也请确认没开静音。';
}
/** Read aloud now (a tap on 🔊 always reads; after an answer only when 自动朗读 is on). */
function say(text: string, force = false, then?: string): void {
  if (force || ttsOn()) speakNow(text, then);
}
/** A German line with a 🔊 button that reads it again. */
function sayLine(text: string, cls = 'p.m-muted'): HTMLElement {
  return h(`${cls}.m-say`, speechAvailable() ? h('button.m-speak', { type: 'button', 'aria-label': '朗读', onclick: () => say(text, true) }, '🔊') : '', h('span', text));
}
function voiceLine(): HTMLElement {
  return h('p#m-voice-note.m-hint', voiceNote);
}

/** ä ö ü ß only (case never counts), with the note that ae / oe / ue / ss count too (1.0.19). */
const UMLAUTS = ['ä', 'ö', 'ü', 'ß'];
function keys(input: HTMLInputElement | HTMLTextAreaElement): HTMLElement {
  return h('div.m-keys', umlautButtons(input, UMLAUTS), h('small.m-muted', '大小写和 ae / oe / ue / ss 不扣分，但会提醒'));
}

// ---- 时长 (1.0.48, Lucas 2026-12-04 选 7): same rule as the computer. A minute counts while the page is in front and
// was touched or typed in within 2 minutes; the server (play_tick) caps it at the real time, so the computer and the
// phone open at once never count twice. It goes into 今日时长 / 总时长 / 连续天数; the save is still never written.
// Without the server the answers' times are credited later (play_offline), so those minutes don't count here as well.
let lastInput = 0;
for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, () => (lastInput = Date.now()), { passive: true, capture: true });
window.setInterval(() => {
  if (cloud.session && !cut && document.visibilityState === 'visible' && Date.now() - lastInput < 120_000) notePlayMinute();
}, 60_000);
// Phones close pages without warning: report what was counted as soon as the page goes to the background.
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void flushPlay());
window.addEventListener('pagehide', () => void flushPlay());

// ---- screens ----------------------------------------------------------------------------------------------------
function header(): HTMLElement {
  const nick = nickNow();
  return h(
    'header.m-head',
    h('div', h('b', '失语纪元'), h('small', ' · 手机复习')),
    h('button.m-link', { onclick: async () => { await signOut(); location.reload(); } }, nick ? `${nick} · 退出` : '退出'),
  );
}

const DAY = 24 * 3600_000;

// ---- small settings kept on this phone ----------------------------------------------------------------------------
function flag(key: string, dflt: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? dflt : v === '1';
  } catch {
    return dflt;
  }
}
function setFlag(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? '1' : '0');
  } catch {
    /* storage blocked */
  }
}
/** 答对自动下一题 (1.0.67): 1.5 s after a right answer, off by default. */
const AKEY = 'wk-m-auto';
const AUTO_MS = 1500;

// 听着复习's 「没记住」 words (1.0.67, 按推荐 8): kept on this phone, the next 单词复习 starts with them.
const MKEY = 'wk-m-missed';
const MISSED_MAX = 50;
function missedList(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(`${MKEY}:${uidNow()}`) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function setMissed(ids: string[]): void {
  try {
    localStorage.setItem(`${MKEY}:${uidNow()}`, JSON.stringify(ids.slice(-MISSED_MAX)));
  } catch {
    /* storage blocked */
  }
}
const addMissed = (id: string) => setMissed([...missedList().filter((x) => x !== id), id]);
const dropMissed = (id: string) => setMissed(missedList().filter((x) => x !== id));

// ---- 加到桌面 (1.0.67, 按推荐 7): Android Chrome offers an install prompt; we keep it for a button ------------------
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
}
let installEvt: InstallEvent | null = null;
const installSlot = h('div');
function standalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}
/** iPhone / iPad (iPadOS reports a Mac with touch). */
function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}
const IKEY = 'wk-m-ios-home';
function drawInstall(): void {
  clear(installSlot);
  if (standalone()) return;
  // iPhone (1.0.70): Safari never offers an install prompt; adding to the home screen is in its share menu.
  if (isIos() && !flag(IKEY, false)) {
    installSlot.append(
      h(
        'div.m-card',
        h('p', h('b', '把复习页加到 iPhone 主屏幕'), h('span.m-muted', '：像 App 一样一点就开，没网也能打开。')),
        h('p.m-muted', 'Safari：点底部的「分享」按钮（方框加向上箭头）→ 往下找「添加到主屏幕」→「添加」。用 iPhone 上的 Chrome 也一样：点地址栏右边的「分享」→「添加到主屏幕」。'),
        h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => { setFlag(IKEY, true); drawInstall(); } }, '知道了')),
      ),
    );
    return;
  }
  if (!installEvt) return;
  installSlot.append(
    h(
      'div.m-card',
      h('p', h('b', '把复习页加到手机桌面'), h('span.m-muted', '：像 App 一样一点就开，没网也能打开。')),
      h('div.m-row', h('button.m-btn', { onclick: async () => { const e = installEvt; installEvt = null; drawInstall(); try { await e?.prompt(); } catch { /* the browser said no */ } } }, '加到桌面')),
    ),
  );
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e as InstallEvent;
  drawInstall();
});
window.addEventListener('appinstalled', () => {
  installEvt = null;
  drawInstall();
});

// ---- 每天提醒我 (1.0.67): a daily calendar event (.ics) ------------------------------------------------------------
const RKEY = 'wk-m-remind';
function reminderBox(): HTMLElement {
  if (isIos()) return iosReminderBox();
  let at = '20:00';
  try {
    at = localStorage.getItem(RKEY) ?? at;
  } catch {
    /* storage blocked */
  }
  const time = h('input.m-input', { type: 'time', value: at, style: 'max-width:9em' }) as HTMLInputElement;
  const note = h('p.m-muted');
  const go = () => {
    const v = time.value || '20:00';
    try {
      localStorage.setItem(RKEY, v);
    } catch {
      /* storage blocked */
    }
    const url = `${location.origin}/m/`;
    const blob = new Blob([reminderIcs(v, url)], { type: 'text/calendar;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: '失语纪元-每天复习提醒.ics' }) as HTMLAnchorElement;
    document.body.append(a);
    a.click();
    a.remove();
    note.textContent = `已下载。打开这个文件，用日历「添加」，以后每天 ${v} 提醒你；点提醒里的链接就回到这里。不想要了在日历里删掉这个日程。`;
  };
  return h('div', h('p', h('b', '每天提醒我'), h('span.m-muted', '：在手机日历里加一个每天重复的提醒，不用装 App、不发推送。')), h('div.m-row', time, h('button.m-btn', { onclick: go }, '下载日历提醒')), note);
}

/** iPhone (1.0.70): Safari adds a calendar event only from a web address, so whole hours link to /m/remind/HH.ics. */
function iosReminderBox(): HTMLElement {
  let hour = 20;
  try {
    hour = Number((localStorage.getItem(RKEY) ?? '20:00').slice(0, 2)) || 20;
  } catch {
    /* storage blocked */
  }
  if (!REMIND_HOURS.includes(hour)) hour = 20;
  const pick = h('select.m-input', { style: 'max-width:9em' }, ...REMIND_HOURS.map((x) => h('option', { value: String(x), selected: x === hour }, `${String(x).padStart(2, '0')}:00`))) as HTMLSelectElement;
  const link = h('a.m-btn', { href: '', style: 'text-align:center;text-decoration:none' }, '加到日历') as HTMLAnchorElement;
  const set = () => {
    const hh = String(Number(pick.value)).padStart(2, '0');
    link.href = `${location.origin}/m/remind/${hh}.ics`;
    try {
      localStorage.setItem(RKEY, `${hh}:00`);
    } catch {
      /* storage blocked */
    }
  };
  pick.addEventListener('change', set);
  set();
  return h(
    'div',
    h('p', h('b', '每天提醒我'), h('span.m-muted', '：在 iPhone 日历里加一个每天重复的提醒，不用装 App、不发推送。')),
    h('div.m-row', pick, link),
    h('p.m-muted', '点「加到日历」，在弹出的页面里点「添加」。不想要了在日历里删掉这个日程。也可以在「提醒事项」里新建一个每天重复的提醒，URL 填 wortklinge.myreverielab.com/m/，点提醒就回到这里。'),
  );
}

/** Sets finished today (each 「今天这一组」 done, counted when it reached the save or still in this phone's queue). */
function setsToday(st: GameState): number {
  const p = st.post;
  return p && p.eDay === dayKey(now(st)) ? p.eClean : 0;
}

/** 今天这一组 (1.0.67, 按推荐 1): review questions, then words met on the computer today or yesterday, then 5 new words.
 *  复习多时少预习 (手机复习页教学评估 8): over `busy` words to review today, or a set under `okRate` right (对 + 差一点),
 *  only `few` new words. */
const SET = { recall: 5, preview: 5, few: 2, busy: 20, okRate: 0.7 };
function pickRecall(st: GameState, skip: Set<string>): string[] {
  const t = now(st);
  const days = new Set([dayKey(t), dayKey(t - DAY)]);
  return Object.entries(st.words)
    .filter(([id, p]) => WORD_BY_ID[id] && !skip.has(id) && p.firstSeen && days.has(dayKey(p.firstSeen)) && !p.retired && !isPlaced(p))
    .sort((a, b) => (b[1].firstSeen ?? 0) - (a[1].firstSeen ?? 0))
    .map(([id]) => id)
    .slice(0, SET.recall);
}

function planSet(st: GameState): { ids: string[]; recall: string[]; preview: string[]; busy: boolean } {
  const ids = pickPhoneRound(st, rng, now(st));
  const recall = pickRecall(st, new Set(ids));
  const busy = phoneOpenWords(st, now(st)).length > SET.busy;
  const preview = pickPreview(st, busy ? SET.few : SET.preview);
  return { ids, recall, preview, busy };
}

let homeNote = '';
function home(note = ''): void {
  atHome = true;
  homeNote = note;
  if (!s) return;
  const t = now(s);
  const open = phoneOpenWords(s, t).length;
  const placed = Object.values(s.words).filter(isPlaced).length;
  const ai = s.level >= AI_TUTOR.grade;
  const st = studyTotals(s);
  const today = todayLog(s);
  const plan = planSet(s);
  const done = setsToday(s);
  const mins = Math.max(3, Math.round(plan.ids.length * 0.35 + Math.min(MAX_COMPOSE, plan.ids.length) * (ai ? 0.6 : 0) + plan.recall.length * 0.3 + plan.preview.length * 0.5));
  const empty = !plan.ids.length && !plan.recall.length && !plan.preview.length;
  // 三角度体检 12 (1.0.88): 入学测试推定会的抽查 counted apart, so 「今天该复习 0 个」 and the set's line agree.
  const nPlaced = plan.ids.filter((id) => phoneKind(s!, id, t) === 'placed').length;
  const nRev = plan.ids.length - nPlaced;
  const parts = [nRev ? `复习 ${nRev} 题` : '', nPlaced ? `抽查 ${nPlaced} 题` : '', plan.recall.length ? `回想新词 ${plan.recall.length} 个` : '', plan.preview.length ? `预习 ${plan.preview.length} 个新词` : ''].filter(Boolean);
  const settings = h(
    'div.m-card',
    speechAvailable() ? h('label.m-toggle', h('input', { type: 'checkbox', checked: ttsOn(), onchange: (e: Event) => setTts((e.target as HTMLInputElement).checked) }), h('span', '答完自动朗读整句（用手机自带的德语语音；随时可以点 🔊 重听）')) : '',
    h('label.m-toggle', h('input', { type: 'checkbox', checked: flag(AKEY, false), onchange: (e: Event) => setFlag(AKEY, (e.target as HTMLInputElement).checked) }), h('span', '答对 1.5 秒后自动下一题（答错总会停下来）')),
    reminderBox(),
  );
  clear(app).append(
    header(),
    h(
      'main#m-home.m-main',
      note ? h('div.m-card.m-ok', note) : '',
      h('div.m-card', h('div.m-big', `${s.name} · ${s.level} 级`), h('p', `今天该复习 ${open} 个${placed ? ` · 入学测试判会、等抽查 ${placed} 个` : ''}`)),
      offline ? syncLine : '', // the numbers may be old: say so where they are
      empty
        ? h('p.m-muted', '现在没有能复习、回想或预习的词。去电脑上打几只怪，学到的词就会出现在这里。')
        : h('button.m-btn.m-primary.m-main-btn', { onclick: () => startRound(true) }, h('b', done ? `再来一组（今天已做 ${done} 组）` : '今天这一组'), h('small', `${parts.join(' · ')} · 约 ${mins} 分钟`)),
      h(
        'div.m-card.m-stats',
        h('div', h('b', `🔥 ${st.streak}`), h('small', '连续天数')),
        h('div', h('b', String(st.known)), h('small', '确认会的词')),
        h('div', h('b', st.accuracy === null ? '—' : `${st.accuracy}%`), h('small', '正确率')),
        h('div', h('b', String(today.correct)), h('small', '今天答对')),
      ),
      pcCard(s),
      installSlot,
      h(
        'details.m-more',
        h('summary', '更多练习'),
        h(
          'div.m-col',
          h('button.m-btn', { disabled: !(open || placed), onclick: () => startRound(false) }, h('b', `只做复习题（${CAMP.round} 题）`), h('small', '不回想新词、不预习')),
          h('div.m-row.m-two', h('button.m-btn', { onclick: () => startDrill('review') }, h('b', '单词复习'), h('small', '学过的词 · 补元音和听写')), h('button.m-btn', { onclick: () => startDrill('preview') }, h('b', '新词预习'), h('small', '游戏里接下来要遇到的'))),
          h('div.m-row.m-two', h('button.m-btn', { onclick: () => listen() }, h('b', '🎧 听着复习'), h('small', listenedToday() ? `今天听了 ${listenedToday()} 个` : '先听、想 3 秒、再看；也可以只听')), h('button.m-btn', { onclick: () => lookup() }, h('b', '🔍 查词'), h('small', '学过的词：中文、例句、读音'))),
          h('button.m-btn', { onclick: () => book() }, '📖 语法书（可以搜，带练习）'),
        ),
      ),
      h('details.m-more', h('summary', '设置和提醒'), settings),
      h(
        'details.m-more',
        h('summary', '怎么用'),
        h(
          'div.m-card.m-muted',
          h('p', '「今天这一组」：先做今天该复习的题（句子里填空，每次换一句；一个词的最后一次复习不给句子、看中文写；还有「明天再写一次确认」、斩杀的词回响抽查和忘了的词），再回想今天和昨天在电脑上新遇到的词，最后预习几个游戏里接下来要遇到的新词（一般 5 个；要复习的超过 20 个、或这一组错得多时只预习 2 个）。不扣血、不限时，随时退出，答过的都算数。做完一组在电脑上攒 1 颗火种（每天最多 3 颗）。'),
          h('p', ai ? `每组挑最多 ${MAX_COMPOSE} 个最需要的词（以前错过的、没造过句的优先），填对后在一个生活情境里用它造一句（21 级起再加一个语法小要求），AI 批改，可以换个情境，也可以跳过。` : `${AI_TUTOR.grade} 级起，每组还会挑几个词让你用它造一句，AI 批改。`),
          h('p', '答错的词在这一组最后会再练一遍，这一遍只练习；忘了的词第二天会回到这里，在句子里重新写对就回到复习。电脑上没做的，照样作为复习怪出现，谁先做算谁的。'),
          h('p', `单词复习：学过的词 ${DRILL.size} 个一组，补元音、听写，再看例句。只练习，不改复习时间；今天该复习的词留给句子里的复习。听着复习里「没记住」的词会先出。`),
          h('p', '听着复习：先只听德语（词和例句），停 3 秒想意思，再看词、例句和中文，点「记得／没记住」。开「只听不看」可以走路、坐车时听：不用看也不用点，屏幕要亮着。只练习，不改复习时间。'),
          h('p', `新词预习：游戏里接下来要遇到的 ${DRILL.size} 个新词，先看例句猜意思（三选一），再看词、中文和读音，再补元音、听写。回到游戏里第一次遇到它们时跳过「先认识它」那一页，直接写；归名、升级还是在游戏里。`),
          h('p', '这里不改存档，只记下你的答案，电脑上的游戏打开时会自动并入；答过的题也算进学习记录和今天答对，在这里学习的时间算进时长。'),
        ),
      ),
      offline ? '' : syncLine,
    ),
  );
  drawInstall();
  drawSync();
  if (offline && !cut) void catchUp(); // back from a round, and the server answers again
}

/** 火种和信 (1.0.59): what the computer's bonfire holds for you; 1.0.67 adds the nearest goal (差一点). */
function pcCard(st: GameState): HTMLElement | string {
  if (st.level < 5 && !st.post?.embers) return '';
  const p = st.post;
  const embers = p?.embers ?? 0;
  // Letters waiting: in the bag, owed, and today's visit if the computer hasn't had it yet (the phone only estimates).
  let letters = 0;
  if (postOpen(st)) {
    const fresh = p?.day !== dayKey(now(st)) && !!nextLetter(st) ? 1 : 0;
    letters = Math.min(POST.cap, inbox(st).length + (p?.owed ?? 0) + fresh);
  }
  const pr = emberProgress(st);
  const parts = [`🔥 火种 ${embers} 颗`, ...(letters ? [`✉ ${letters} 封信`] : [])];
  let goal = '';
  try {
    goal = nearGoals(st, 1)[0]?.text ?? '';
  } catch {
    goal = '';
  }
  return h(
    'div.m-card',
    h('p', h('b', '电脑上在等你：'), parts.join(' · ')),
    goal ? h('p', h('b', '差一点：'), goal) : '',
    h('p.m-muted', pr.left ? `每做完一组「今天这一组」攒 1 颗火种（今天已攒 ${pr.gotToday}/${POST.emberPerDay}）。火种在电脑的篝火旁换铁箱，或让信使提前送信。` : `今天的 ${POST.emberPerDay} 颗火种都攒到了，接着做只是多练。`),
  );
}

function book(): void {
  if (!s) return;
  atHome = true; // reading only: a new version may reload here
  const st = s;
  app.textContent = '正在打开语法书…';
  // Loaded on first use (1.0.49): the book's text is ~190 KB the review screens never need.
  void import('./book').then(({ openBook }) => openBook({ app, header, say: (t) => say(t, true), back: () => home(), level: st.level, seen: st.gram?.boards ?? [], state: st })).catch(() => home('语法书没打开：没有网络，而且这台手机还没下载过语法书。联网打开一次以后就能离线看。'));
}

/** 「📖 语法书：条目」 under a slip (三档判分): the entry laid over the question, 「回到题目」 closes it. */
function bookSheet(id: string, back: () => void): void {
  if (!s) return;
  const st = s;
  const y = window.scrollY;
  void import('./book')
    .then(({ entrySheet }) => {
      const el = entrySheet({ app, header, say: (t) => say(t, true), back: () => home(), level: st.level, seen: st.gram?.boards ?? [], state: st }, id, () => {
        el?.remove();
        window.scrollTo(0, y);
        back();
      });
      if (el) document.body.append(el);
    })
    .catch(() => setVoiceNote('语法书没打开：没有网络，而且这台手机还没下载过语法书。'));
}

// ---- 查词 (1.0.49, Lucas 2026-12-04 选 10): your own words (met in the game), read-only, same words as the 图鉴 --------
function fold(x: string): string {
  return x.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}
function statusZh(id: string): string {
  const p = s!.words[id];
  if (!p) return '还没遇见';
  const k = phoneKind(s!, id, now(s!));
  if (p.retired) return k === 'recheck' ? '已斩杀 · 今天回响抽查' : '已斩杀';
  if (isPlaced(p)) return '入学测试判会，等抽查';
  if (p.pend) return k === 'pend' ? '今天再写一次确认' : '明天再写一次确认';
  if (k === 'relearn') return '忘了，今天在这里重新写对';
  if (p.lapsed) return '忘了，要重新打';
  const st = (p.stage ?? 0) >= 3 ? '已经会了' : `学习中 · 归名 ${p.stage ?? 0}/3`;
  return k === 'due' ? `${st} · 今天该复习` : st;
}
let lookQ = '';
function lookup(): void {
  if (!s) return;
  atHome = true;
  const st = s;
  const box = h('input.m-input', { type: 'search', value: lookQ, placeholder: '德语或中文，如 Bahnhof、车站', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' }) as HTMLInputElement;
  const list = h('div');
  const mine = Object.keys(st.words).filter((id) => WORD_BY_ID[id]);
  const draw = () => {
    lookQ = box.value;
    const q = fold(box.value.trim());
    clear(list);
    if (!q) return void list.append(h('p.m-muted', `可以搜你在游戏里遇见过的 ${mine.length} 个词。`));
    const hits = mine.filter((id) => { const w = WORD_BY_ID[id]; return fold(w.de).includes(q) || fold(fullForm(w)).includes(q) || w.zh.includes(box.value.trim()); }).slice(0, 30);
    if (!hits.length) return void list.append(h('p.m-muted', '你学过的词里没有。只能搜游戏里遇见过的词。'));
    for (const id of hits) {
      const w = WORD_BY_ID[id];
      const p = st.words[id];
      const ex = exampleOf(id, rng);
      list.append(
        h(
          'div.m-card',
          h('div.m-say', speechAvailable() ? h('button.m-speak', { type: 'button', 'aria-label': '朗读', onclick: () => say(fullForm(w), true) }, '🔊') : '', h('b', fullForm(w))),
          h('p', zhWithPos(w)),
          w.pl && w.pl !== '-' ? h('p.m-muted', `复数：die ${pluralsOf(w).join(' / ')}`) : '',
          w.art2 ? h('p.m-muted', bothArticles(w)) : '',
          h('p.m-muted', `${statusZh(id)} · 认得 ${p?.read ? '✓' : '—'} 会写 ${p?.write ? '✓' : '—'} · 对 ${p?.correct ?? 0} / 错 ${p?.wrong ?? 0}`),
          ex ? sayLine(ex.de, 'p') : '',
          ex ? h('p.m-muted', ex.zh) : '',
        ),
      );
    }
  };
  box.addEventListener('input', draw);
  draw();
  clear(app).append(header(), h('main.m-main', h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => home() }, '← 回首页')), h('div.m-big', '查词'), box, voiceLine(), list));
  box.focus();
}

// ---- 听着复习 (1.0.49, Lucas 2026-12-04 选 11; 先听、想、再看 = 手机复习页教学评估 6): each word is first only heard —
// the word, then its example sentence — with a big speaker on the screen; 3 s to think of the meaning, then the word,
// the sentence and the Chinese show and the Chinese meaning is read; then 记得 / 没记住 (8 s without a tap goes on,
// counting as neither). 「揭晓」 shows it early. 「只听不看」 (走路、坐车): nothing to read, the Chinese is read after the
// pause and the next word follows by itself; 「没记住」 still marks the word. Without a German voice it shows at once,
// as before. Practice only: no 答对, nothing sent, the schedule stays. 「没记住」 words are kept on this phone for the
// next 单词复习.
const LISTEN_N = 20;
function listenKey(): string {
  return `wk-m-listen:${uidNow()}:${new Date().toDateString()}`;
}
function listenedToday(): number {
  try {
    return Number(localStorage.getItem(listenKey()) ?? 0) || 0;
  } catch {
    return 0;
  }
}
function noteListened(): void {
  try {
    localStorage.setItem(listenKey(), String(listenedToday() + 1));
  } catch {
    /* storage blocked */
  }
}
function speakParts(parts: Array<{ text: string; lang: string }>, done: () => void): void {
  if (!speechAvailable()) return void window.setTimeout(done, 3000);
  try {
    speechSynthesis.cancel();
    if (!voice) pickVoice();
    parts.forEach((x, i) => {
      const u = new SpeechSynthesisUtterance(x.text);
      u.lang = x.lang;
      if (x.lang.startsWith('de') && voice) u.voice = voice;
      u.rate = x.lang.startsWith('de') ? 0.85 : 1;
      if (i === parts.length - 1) u.onend = () => done();
      current = u;
      speechSynthesis.speak(u);
    });
  } catch {
    window.setTimeout(done, 3000);
  }
}
const THINK_MS = 3000;
const BLIND_KEY = 'wk-m-listen-blind';
function listen(): void {
  if (!s) return;
  atHome = false;
  // Words the phone reviews in a sentence today first (listening is a warm-up for them), then the 单词复习 list.
  const open = phoneOpenWords(s, now(s)).filter((id) => WORD_BY_ID[id]);
  const ids = [...new Set([...open, ...pickDrill(s, rng, LISTEN_N)])].slice(0, LISTEN_N);
  if (!ids.length) return home('还没有学过的词可以听。先在电脑上打几只怪。');
  const voiced = speechAvailable();
  const missed: string[] = [];
  let i = 0;
  let timer = 0;
  let token = 0;
  const finish = () => {
    window.clearTimeout(timer);
    if (speechAvailable()) speechSynthesis.cancel();
    atHome = true;
    clear(app).append(
      header(),
      h(
        'main.m-main',
        h('div.m-card.m-ok', h('b', `听完了 ${Math.min(i, ids.length)} 个`), h('p.m-muted', '只是练习，不改复习时间、不算答对。')),
        missed.length ? h('p.m-label', '没记住的（下次单词复习先出）') : '',
        ...missed.map((id) => sayLine(`${fullForm(WORD_BY_ID[id])} · ${WORD_BY_ID[id].zh}`, 'p')),
        h('div.m-row', h('button.m-btn.m-primary', { onclick: () => listen() }, '再听一组'), missed.length ? h('button.m-btn', { onclick: () => startDrill('review') }, '去单词复习') : '', h('button.m-btn.m-ghost', { onclick: () => home() }, '回首页')),
      ),
    );
  };
  const step = () => {
    window.clearTimeout(timer);
    if (i >= ids.length) return finish();
    const my = ++token;
    const id = ids[i];
    const w = WORD_BY_ID[id];
    const ex = exampleOf(id, rng);
    const blind = voiced && flag(BLIND_KEY, false);
    const german = [{ text: fullForm(w), lang: 'de-DE' }, ...(ex ? [{ text: ex.de, lang: 'de-DE' }] : [])];
    let marked = false;
    const mark = () => {
      if (marked) return;
      marked = true;
      if (!missed.includes(id)) missed.push(id);
      addMissed(id);
    };
    /** true = 记得, false = 没记住, null = went on by itself (counts as neither). */
    const next = (ok: boolean | null) => {
      if (my !== token) return;
      noteListened();
      if (ok === false) mark();
      i++;
      step();
    };
    const stage = h('div.m-card.m-listen');
    const buttons = h('div.m-row');
    const later = (ms: number, f: () => void) => {
      // A cancelled utterance of an earlier word can still call back: it must not clear this word's timer.
      if (my !== token) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => my === token && f(), ms);
    };
    let shown = false;
    /** The word, its sentence and the Chinese on screen; the Chinese meaning read; then 记得 / 没记住. */
    const reveal = () => {
      if (my !== token || shown) return;
      shown = true;
      window.clearTimeout(timer);
      clear(stage).append(h('div.m-big', fullForm(w)), h('p', h('b', w.zh)), ex ? h('p', ex.de) : '', ex ? h('p.m-muted', ex.zh) : '');
      clear(buttons).append(h('button.m-btn.m-primary', { onclick: () => next(true) }, '记得'), h('button.m-btn', { onclick: () => next(false) }, '没记住'));
      if (voiced) speakParts([{ text: w.zh, lang: 'zh-CN' }], () => later(8000, () => next(null)));
      else later(11000, () => next(null));
    };
    // 只听不看: German, 3 s, the Chinese (meaning, then the sentence), and on to the next word.
    const blindRun = () => speakParts(german, () => later(THINK_MS, () => speakParts([{ text: w.zh, lang: 'zh-CN' }, ...(ex ? [{ text: ex.zh, lang: 'zh-CN' }] : [])], () => later(1500, () => next(marked ? false : null)))));
    // 先听、想、再看: the German, then 3 s, then the word on screen (a replay before that waits again).
    const lookRun = () => speakParts(german, () => !shown && later(THINK_MS, reveal));
    const replay = h('button.m-btn.m-ghost', { onclick: () => (blind ? blindRun() : lookRun()) }, '🔊 再听');
    const toggle = voiced
      ? h('label.m-toggle', h('input', { type: 'checkbox', checked: blind, onchange: (e: Event) => { setFlag(BLIND_KEY, (e.target as HTMLInputElement).checked); token++; step(); } }), h('span', '只听不看（走路、坐车时用：不用看屏幕，也不用点；屏幕要亮着，锁屏后手机会停止朗读）'))
      : '';
    clear(app).append(
      header(),
      h(
        'main.m-main',
        h('p.m-muted', `听着复习 ${i + 1} / ${ids.length} · 只练习，不改复习时间`),
        stage,
        voiceLine(),
        buttons,
        h('div.m-row', replay, h('button.m-btn.m-ghost', { onclick: () => ((token = -1), finish()) }, '停')),
        toggle,
      ),
    );
    if (!voiced) return reveal();
    if (blind) {
      const missBtn = h('button.m-btn', { onclick: () => { mark(); missBtn.textContent = '记下了：没记住'; (missBtn as HTMLButtonElement).disabled = true; } }, '没记住') as HTMLButtonElement;
      stage.append(h('div.m-big.m-ear', '🎧'), h('p.m-muted', '先听德语，停 3 秒想意思，再听中文'));
      buttons.append(missBtn);
      blindRun();
      return;
    }
    stage.append(h('button.m-ear', { type: 'button', 'aria-label': '再听一遍', onclick: () => lookRun() }, '🔊'), h('p.m-muted', '先听，想想它是什么意思'));
    buttons.append(h('button.m-btn.m-primary', { onclick: () => reveal() }, '揭晓'));
    lookRun();
  };
  step();
}

// ---- 复习一组 / 今天这一组 -----------------------------------------------------------------------------------------
interface Round {
  /** 今天这一组 (1.0.67): review questions, then 回想新词, then 预习; false = 只做复习题. */
  set: boolean;
  ids: string[];
  at: number;
  right: number;
  wrong: number;
  /** 勉强通过 (三档判分, 手机复习页教学评估 1): the right word with its form off, or 造句 still wrong after one fix. */
  shaky: number;
  /** 造句 (Lucas 2026-11-29 按推荐): at most MAX_COMPOSE words a round get an own sentence. */
  compose: Set<string>;
  /** Words answered wrong: asked once more at the end of the round, practice only (the schedule is not touched). */
  retry: string[];
  /** The sentence each counted question used: 「再练一遍」 takes another one (手机复习页教学评估 4). */
  seen: Record<string, string>;
  /** Index into retry while the practice pass runs. */
  rt: number;
  /** 回想新词: words met on the computer today or yesterday, practice only. */
  recall: string[];
  rc: number;
  recallOk: number;
  /** 预习 at the end of a set. */
  preview: string[];
  /** More than SET.busy words to review today: the set brought only SET.few new words. */
  busy: boolean;
  previewDone: number;
  /** Embers today when the round started (for the closing card). */
  embers0: number;
}

const MAX_COMPOSE = 3;

/** Which due 语境复习 words of the round write a sentence: words with past mistakes first, then words never written
 *  here, then the rest; at most MAX_COMPOSE. Only from the AI level on, only 语境复习 (not checks or 复发). */
function pickCompose(st: GameState, ids: string[]): Set<string> {
  if (st.level < AI_TUTOR.grade) return new Set();
  const done = composedSet();
  const t = now(st);
  const rank = (id: string) => {
    const p = st.words[id];
    return (p && (p.wrong > 0 || p.lapsed) ? 0 : 2) + (done.has(id) ? 1 : 0);
  };
  return new Set(ids.filter((id) => phoneKind(st, id, t) === 'due').map((id, i) => ({ id, i, r: rank(id) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, MAX_COMPOSE).map((x) => x.id));
}

function startRound(set: boolean): void {
  if (!s) return;
  atHome = false;
  const plan = set ? planSet(s) : { ids: pickPhoneRound(s, rng, now(s)), recall: [], preview: [], busy: false };
  if (!plan.ids.length && !plan.recall.length && !plan.preview.length) return home();
  next({ set, ids: plan.ids, at: 0, right: 0, wrong: 0, shaky: 0, compose: pickCompose(s, plan.ids), retry: [], seen: {}, rt: 0, recall: plan.recall, rc: 0, recallOk: 0, preview: plan.preview, busy: plan.busy, previewDone: 0, embers0: emberProgress(s).gotToday });
}

type Mode = 'count' | 'retry' | 'recall';

/** 待确认 / 回响抽查 on the phone: the field's verification, Chinese shown, the whole word typed (nouns with the article). */
function checkQuestion(id: string, kind: 'pend' | 'recheck'): Question {
  const w = WORD_BY_ID[id];
  const art = hasArticleQuestion(w);
  const days = Math.round((now(s!) - (s!.words[id]?.retired ?? 0)) / DAY);
  return { type: 'typed', review: id, prompt: `${kind === 'pend' ? '再写一次确认（写对就斩杀）' : `回响抽查：${days} 天前斩杀的词，还记得吗`}：看中文默写${art ? '，带上冠词' : ''}`, focus: zhWithPos(w), withArticle: art, answer: fullForm(w) } as Question;
}

function questionFor(id: string, mode: Mode, seen = ''): Question | null {
  if (!s) return null;
  // 手机复习页教学评估 8: no 「复习伙伴」 line on the phone; 4: the practice pass takes a sentence not just asked.
  if (mode !== 'count') {
    const q = reviewQuestion(s, id, rng, { noPartner: true, avoid: seen || undefined });
    if (!q) return null;
    return { ...q, prompt: q.prompt.replace(/^[^：]*：/, mode === 'retry' ? '再练一遍：' : '回想今天新遇到的词：') };
  }
  const kind = phoneKind(s, id, now(s));
  if (!kind) return null;
  if (kind === 'pend' || kind === 'recheck') return checkQuestion(id, kind);
  const q = reviewQuestion(s, id, rng, { noPartner: true });
  if (q && kind === 'relearn') q.prompt = q.prompt.replace(/^复习/, '忘了的词 · 在句子里重新写对它');
  return q;
}

function next(r: Round): void {
  if (!s) return;
  while (r.at < r.ids.length) {
    const q = questionFor(r.ids[r.at], 'count');
    if (q) return ask(r, q, 'count');
    r.at++;
  }
  while (r.rt < r.retry.length) {
    const q = questionFor(r.retry[r.rt], 'retry', r.seen[r.retry[r.rt]]);
    if (q) return ask(r, q, 'retry');
    r.rt++;
  }
  while (r.rc < r.recall.length) {
    const q = questionFor(r.recall[r.rc], 'recall');
    if (q) return ask(r, q, 'recall');
    r.rc++;
  }
  if (r.preview.length && !r.previewDone) {
    let ids = r.preview.filter((id) => !s!.words[id]);
    // 复习多时少预习: a set that went badly ends with 2 new words, not 5.
    const n = r.right + r.shaky + r.wrong;
    const shaky = n >= 3 && (r.right + r.shaky) / n < SET.okRate;
    const note = shaky && ids.length > SET.few ? `这一组复习错得有点多，今天只预习 ${SET.few} 个新词，先把要复习的词巩固好。` : r.busy && ids.length ? `今天要复习的词比较多，这一组只预习 ${SET.few} 个新词。` : undefined;
    if (shaky) ids = ids.slice(0, SET.few);
    r.previewDone = ids.length || -1;
    if (ids.length) return drillStep({ mode: 'preview', ids, pass: 0, passes: [0, 2], at: 0, order2: shuffled(ids), p1: {}, p2: {}, counted: [], onDone: () => finishRound(r), note });
  }
  finishRound(r);
}

function progress(r: Round, mode: Mode): HTMLElement {
  if (mode === 'retry') return h('p.m-muted', `再练一遍答错的词 ${Math.min(r.rt + 1, r.retry.length)} / ${r.retry.length} · 只练习，不改复习时间`);
  if (mode === 'recall') return h('p.m-muted', `回想今天和昨天新遇到的词 ${Math.min(r.rc + 1, r.recall.length)} / ${r.recall.length} · 只练习`);
  return h('p.m-muted', `${r.set ? '今天这一组 · ' : ''}复习 ${Math.min(r.at + 1, r.ids.length)} / ${r.ids.length} · 对 ${r.right}${r.shaky ? ` · 差一点 ${r.shaky}` : ''} · 错 ${r.wrong}`);
}

/** Keeps the keyboard up (1.0.67, 按推荐 4): a button that never takes the focus from the input. */
function keepFocus(): Record<string, (e: Event) => void> {
  return { onmousedown: (e: Event) => e.preventDefault() };
}

/** One question. The result shows under it in place, the input keeps the focus (the keyboard stays up), and Enter on
 *  the keyboard goes on. 造句 after a right fill-in opens its own screen. */
function ask(r: Round, q: Question, mode: Mode): void {
  if (mode === 'count' && q.review) r.seen[q.review] = q.full ?? '';
  const input = h('input.m-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: q.withArticle ? 'der / die / das + 名词' : q.type === 'typed' ? '打出整个词' : '打出空里的词' }) as HTMLInputElement;
  let zhOpen = false;
  const zhRow = h('div');
  const drawZh = () => clear(zhRow).append(q.zhHidden ? (zhOpen ? h('p.m-muted', `中文：${q.zhHidden}`) : h('button.m-link', { ...keepFocus(), onclick: () => { zhOpen = true; drawZh(); } }, '看中文')) : '');
  drawZh();
  // The result goes above the input: with the keyboard up the browser keeps the input in view, so the result shows too.
  const fb = h('div.m-fb');
  const kb = keys(input);
  let goOn: (() => void) | null = null;
  let token = 0;
  const actions = h('div.m-row', h('button.m-btn.m-primary', { ...keepFocus(), onclick: () => input.value.trim() && submit(input.value) }, '写'), h('button.m-btn', { ...keepFocus(), onclick: () => submit('') }, '不会'), h('button.m-btn.m-ghost', { onclick: () => home() }, '退出'));
  const submit = (text: string) => {
    if (goOn) return;
    const out = mode === 'count' ? answer(r, q, text) : practice(r, q, text, mode);
    if (out === 'compose') return;
    input.readOnly = true;
    const my = ++token;
    goOn = () => {
      if (my !== token) return;
      token++;
      next(r);
    };
    actions.replaceWith(h('div.m-row', h('button.m-btn.m-primary', { ...keepFocus(), onclick: () => goOn?.() }, '下一题 ⏎'), h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')));
    const card = h(`div.m-card.${out.slip ? 'm-shaky' : out.ok ? 'm-ok' : 'm-no'}`, ...out.lines);
    // 「📖 语法书：条目」 (三档判分): the entry laid over the question; 「回到题目」 comes back here with the keyboard.
    const def = out.book ? BOOK_DEFS.find((d) => d.id === out.book) : undefined;
    if (def) card.append(h('button.m-link.m-book-link', { onclick: () => bookSheet(def.id, () => input.focus()) }, `📖 语法书：${def.tab}`));
    clear(fb).append(card, voiceLine());
    kb.remove();
    if (out.ok && !out.slip && flag(AKEY, false)) window.setTimeout(() => goOn?.(), AUTO_MS);
    input.scrollIntoView?.({ block: 'nearest' });
  };
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (goOn) goOn();
    else if (input.value.trim()) submit(input.value);
  });
  clear(app).append(
    header(),
    h(
      'main.m-main',
      progress(r, mode),
      h('p.m-prompt', q.prompt),
      h('div.m-focus', q.focus),
      q.formHint ? h('p.m-hint', `提示：${q.formHint}`) : '',
      q.defHint ? h('p.m-hint.m-mono', q.defHint) : '',
      zhRow,
      fb,
      input,
      kb,
      actions,
      mode === 'count' ? syncLine : '',
    ),
  );
  drawSync();
  input.focus();
}

interface Shown {
  ok: boolean;
  lines: Array<HTMLElement | string>;
  /** 差一点 (三档判分): counted as 勉强通过, shown in amber. */
  slip?: boolean;
  /** The 语法书 entry that explains the slip. */
  book?: string;
}

/** Notes worth showing under an answer: the correct answer and the sentence already have their own lines. */
function noteLines(q: Question, notes: string[]): HTMLElement[] {
  return notes.filter((n) => !n.startsWith('正确答案') && n !== q.full).map((n) => h('p.m-hint', n));
}

/** A counted answer: graded, recorded, shown. 'compose' = a right fill-in that goes on to 造句. A slip (三档判分,
 *  手机复习页教学评估 1) — the right word, its form off — is recorded as 勉强通过 (shaky): sooner again, never a
 *  relapse; a spot check counts as confirmed, a 复发 word goes back to the reviews. It is practised again at the end. */
function answer(r: Round, q: Question, text: string): Shown | 'compose' {
  const id = q.review!;
  const w = WORD_BY_ID[id];
  const kind = phoneKind(s!, id, now(s!));
  const v = gradeQuestion(s!, null as unknown as Battle, q, text);
  const typo = !v.ok && (kind === 'pend' || kind === 'recheck') && typoOk(text, w, !!q.withArticle);
  const slip = !v.ok && !typo ? v.slip : undefined;
  const ok = v.ok || typo || !!slip;
  say(q.full ?? fullForm(w));
  if (ok && !slip && kind === 'due' && r.compose.has(id)) {
    compose(r, q, 0);
    return 'compose';
  }
  if (!ok || slip) r.retry.push(id);
  const res = record(r, id, slip ? 'shaky' : ok ? 'clean' : 'wrong');
  const full = q.full ? sayLine(q.full) : sayLine(fullForm(w));
  const notes = noteLines(q, v.notes);
  const wrongLines = [h('p', `你写的：${text || '（空）'}`), h('p', h('b', `正确答案：${q.answer ?? ''}`)), full, ...notes];
  const nextLine = res && res.next ? h('p.m-muted', `下次复习：${gapZh(res.next)}`) : '';
  if (slip) {
    const head = kind === 'placed' ? '抽查算确认会了，已斩杀' : kind === 'relearn' ? '回到复习' : '这个词会复习得勤一点，不算忘了';
    const lines = [h('b', `差一点 · 词对了，${slip.what}`), h('p', `你写的：${text}`), h('p', h('b', `正确答案：${q.answer ?? ''}`)), full, ...slip.lines.map((l) => h('p.m-hint', l)), h('p.m-muted', `${fullForm(w)}：${head}${kind === 'placed' ? '' : '，这一组最后再练一遍'}。`), kind === 'placed' ? '' : nextLine];
    return { ok: true, slip: true, book: slip.book, lines };
  }
  switch (kind) {
    case 'placed':
      return ok ? { ok, lines: [h('b', `✓ 抽查 · ${fullForm(w)}：确认会了，已斩杀`), full, ...notes] } : { ok, lines: [h('b', `没答上：${fullForm(w)}，明天在这里重新写（电脑上也会作为复习怪出现）`), ...wrongLines] };
    case 'pend':
    case 'recheck': {
      const pass = kind !== 'recheck' ? '斩杀了' : s?.words[id]?.sure ? '还记得，永久斩杀' : '还记得，三周后再查最后一次';
      return ok ? { ok, lines: [h('b', typo ? `差一个字母：${fullForm(w)}。算你会，${pass}` : `✓ ${fullForm(w)}：${pass}`), full, ...notes] } : { ok, lines: [h('b', kind === 'recheck' ? `有点忘了：${fullForm(w)}，明天在这里重新写` : `还没牢：${fullForm(w)}，回到正常复习`), ...wrongLines] };
    }
    case 'relearn':
      return ok ? { ok, lines: [h('b', `✓ 重新写对了 · ${fullForm(w)}：回到复习`), full, ...notes, nextLine] } : { ok, lines: [h('b', `还没写对：${fullForm(w)}，明天在这里再来（电脑上也会作为复习怪出现）`), ...wrongLines] };
    default:
      return ok ? { ok, lines: [h('b', `✓ 复习 · ${fullForm(w)}`), full, ...notes, res && !res.next ? h('p.m-muted', '这个词以后不用再复习了') : nextLine] } : { ok, lines: [h('b', `忘了：${fullForm(w)}，明天在这里重新写（电脑上也会作为复习怪出现）`), ...wrongLines] };
  }
}

/** The practice passes (答错再练, 回想新词): graded, shown, never recorded. */
function practice(r: Round, q: Question, text: string, mode: Mode): Shown {
  const w = WORD_BY_ID[q.review!];
  const v = gradeQuestion(s!, null as unknown as Battle, q, text);
  say(q.full ?? fullForm(w));
  if (mode === 'retry') r.rt++;
  else {
    r.rc++;
    if (v.ok) r.recallOk++;
  }
  const full = sayLine(q.full ?? fullForm(w));
  if (v.ok) return { ok: true, lines: [h('b', `✓ ${mode === 'retry' ? '这次写对了' : '记得'}：${fullForm(w)}`), full, ...noteLines(q, v.notes)] };
  if (v.slip) return { ok: true, slip: true, book: v.slip.book, lines: [h('b', `差一点 · 词对了，${v.slip.what}`), h('p', h('b', `正确答案：${q.answer ?? ''}`)), full, ...v.slip.lines.map((l) => h('p.m-hint', l))] };
  return { ok: false, lines: [h('b', `${mode === 'retry' ? '还是没写对' : '没想起来'}：${fullForm(w)} · ${w.zh}`), h('p', h('b', `正确答案：${q.answer ?? ''}`)), full] };
}

/** Fill-in right on a due 语境复习 word: now an own sentence. Right = clean; wrong after one fix = shaky. */
/** 造句 (情境和小要求, 手机复习页教学评估 7): a situation of the word's 生活情境 and, from 21, one small grammar
 *  requirement; both are the AI's task. `shift` = taps on 「换个情境」. */
function compose(r: Round, q: Question, tries: number, lines: HTMLElement[] = [], draft = '', shift = 0): void {
  if (!s) return;
  const w = WORD_BY_ID[q.review!];
  const name = w.art ? `${w.art} ${w.de}` : w.de;
  const pw = s.words[w.id];
  const ct = composeTask(w, s.level, (pw?.correct ?? 0) + (pw?.wrong ?? 0) + shift);
  const reqDef = ct.req ? BOOK_DEFS.find((d) => d.id === ct.req!.book) : undefined;
  const box = h('textarea.m-input', { rows: 3, autocapitalize: 'sentences', spellcheck: 'false', placeholder: `用 ${name} 写一句话` }) as HTMLTextAreaElement;
  box.value = draft;
  const msg = h('p.m-hint');
  let busy = false;
  let left = false; // 跳过造句 while the AI was still at it: its answer comes too late
  const send = async () => {
    if (busy) return;
    const text = box.value.trim();
    const pre = gradeCompose(text, w);
    if (!pre.ok) return void (msg.textContent = pre.notes.join('；') || '再看看这句。');
    msg.textContent = 'AI 批改中…';
    busy = btn.disabled = true;
    const g = await aiGrade(text, w, ct.task, s!.level, knownWords(s!));
    if (left) return;
    busy = btn.disabled = false;
    if ('error' in g) {
      const why = g.error === 'quota' ? '今天的 AI 次数用完了' : g.error === 'login' ? '登录过期了' : 'AI 暂时不可用';
      return composed(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)}`), h('p.m-muted', `${why}，这题按填空算。`)]);
    }
    const out = gradeLines(g, text).map((l) => h('p', l.text));
    markComposed(w.id);
    if (g.ok) return composed(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)} · 造句对了`), sayLine(text, 'p'), ...out]);
    if (tries >= 1) return composed(r, w.id, 'shaky', [h('b', `复习算勉强通过：${fullForm(w)}`), h('p', `你写的：${text}`), ...out, h('p.m-muted', '填空对了，造句还有问题：这个词会复习得勤一点，不算忘了。')]);
    compose(r, q, tries + 1, [h('p', `你写的：${text}`), ...out, h('p.m-muted', '改一改再交一次。')], text, shift);
  };
  const btn = h('button.m-btn.m-primary', { onclick: () => void send() }, tries ? '再交一次' : '交给 AI 批改') as HTMLButtonElement;
  // 跳过造句 works while the AI grades too (1.0.113: with a dead network that could take minutes). The word is recorded
  // once, here; 1.0.48: it used to be recorded twice and the next one was skipped.
  const skip = h('button.m-btn', { onclick: () => { if (left) return; left = true; composed(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)}`), h('p.m-muted', '跳过造句，按填空算。')]); } }, '跳过造句');
  clear(app).append(
    header(),
    h(
      'main.m-main',
      progress(r, 'count'),
      h('div.m-card.m-ok', h('b', `✓ ${q.type === 'typed' ? '写对了' : '填对了'}：${fullForm(w)}`), sayLine(q.full ?? fullForm(w))),
      voiceLine(),
      ...(lines.length ? [h('div.m-card.m-no', ...lines)] : []),
      h('p.m-prompt', `现在用 ${name}（${w.zh}）造一句：`),
      h(
        'div.m-card.m-scene',
        h('p', h('b', '情境：'), `${ct.scene}。写一句你在这个情境里会说的话。`),
        ct.req ? h('p', h('b', '小要求：'), ct.req.text, reqDef ? h('button.m-link.m-book-link', { onclick: () => bookSheet(reqDef.id, () => box.focus()) }, ` 📖 ${reqDef.tab}`) : '') : '',
        tries ? '' : h('button.m-link', { onclick: () => !busy && compose(r, q, tries, lines, box.value, shift + 1) }, '换个情境'),
      ),
      box,
      keys(box),
      msg,
      h('div.m-row', btn, skip),
    ),
  );
  box.focus();
}

/** 造句 done: record it and show the result on its own screen. */
function composed(r: Round, id: string, result: ReviewResult, lines: Array<HTMLElement | string>): void {
  const res = record(r, id, result);
  const nextLine = res && !res.placed ? (res.next ? `下次复习：${gapZh(res.next)}` : '这个词以后不用再复习了') : '';
  const btn = h('button.m-btn.m-primary', { onclick: () => next(r) }, '下一题');
  clear(app).append(header(), h('main.m-main', progress({ ...r, at: r.at - 1 }, 'count'), h('div.m-card.m-ok', ...lines, nextLine ? h('p.m-muted', nextLine) : ''), voiceLine(), h('div.m-row', btn, h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')), syncLine));
  drawSync();
  btn.focus();
}

/** One answer that counts: laid over the save here at once, queued for review_log (the computer folds it in). */
function saveAnswer(id: string, result: ReviewResult) {
  given++;
  const at = now(s!);
  const res = applyReviewEvent(s!, { id: Number.MAX_SAFE_INTEGER, word: id, result, at } as ReviewEvent);
  writeQueue([...readQueue(), { word: id, result, at }]);
  void flushQueue();
  return res;
}

function record(r: Round, id: string, result: ReviewResult) {
  const res = saveAnswer(id, result);
  if (result === 'wrong') r.wrong++;
  else if (result === 'shaky') r.shaky++;
  else r.right++;
  r.at++;
  return res;
}

/** The closing card (1.0.67, 按推荐 4): what went wrong, the ember, tomorrow, the streak. */
function finishRound(r: Round): void {
  if (!s) return;
  atHome = true;
  if (r.set) saveAnswer(SET_MARK, 'preview');
  const st = s;
  const t = now(st);
  const pr = emberProgress(st);
  const gained = pr.gotToday - r.embers0;
  const wrongIds = [...new Set(r.retry)];
  const tomorrow = phoneOpenWords(st, t + DAY).length;
  const totals = studyTotals(st);
  const today = todayLog(st);
  const kept = today.correct + today.wrong > 0 || today.minutes > 0;
  const counted = r.right + r.shaky + r.wrong;
  const lines = [
    counted ? `复习 ${counted} 题：对 ${r.right}${r.shaky ? `，差一点 ${r.shaky}` : ''}，错 ${r.wrong}` : '',
    r.recall.length ? `回想新词 ${r.recallOk} / ${r.recall.length}` : '',
    r.previewDone > 0 ? `预习了 ${r.previewDone} 个新词（游戏里遇到时直接写）` : '',
  ].filter(Boolean);
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('div.m-card.m-ok', h('div.m-big', r.set ? '今天这一组做完了' : '这一组做完了'), ...lines.map((l) => h('p', l))),
      h(
        'div.m-card',
        r.set ? h('p', gained > 0 ? `🔥 火种 +1（今天 ${pr.gotToday}/${POST.emberPerDay}），电脑的篝火旁可以换铁箱或让信使提前送信` : `今天的 ${POST.emberPerDay} 颗火种都攒到了，这一组是多练的`) : '',
        h('p', tomorrow ? `明天这里有 ${tomorrow} 个复习在等你` : '明天没有到期的复习，可以来回想新词、预习'),
        h('p', kept ? `连续 ${totals.streak} 天，今天已经续上了` : `连续 ${totals.streak} 天`),
      ),
      h('div.m-row', r.set ? h('button.m-btn.m-primary', { onclick: () => startRound(true) }, '再来一组') : '', h('button.m-btn', { onclick: () => home() }, '回首页')),
      wrongIds.length ? h('div.m-card.m-list', h('p.m-label', '这一组要再看看的词（会在这里再出，点 🔊 听）'), ...wrongIds.map((id) => sayLine(`${fullForm(WORD_BY_ID[id])} · ${WORD_BY_ID[id].zh}`, 'p'))) : '',
      syncLine,
    ),
  );
  drawSync();
  window.scrollTo(0, 0);
}

// ---- 单词快刷 (Lucas 2026-11-30 按推荐): 补元音 → 听写 → 例句回顾 --------------------------------------------------
interface Drill {
  mode: 'review' | 'preview';
  ids: string[];
  /** 0 = 新词预习's first look (word, meaning, sound, example), 1 = 补元音, 2 = 听写. */
  pass: 0 | 1 | 2;
  /** The passes in order (今天这一组's 预习 skips 补元音). */
  passes: Array<0 | 1 | 2>;
  at: number;
  order2: string[];
  p1: Record<string, boolean>;
  p2: Record<string, boolean>;
  counted: string[];
  /** Instead of the summary (今天这一组 goes on to its closing card). */
  onDone?: (d: Drill) => void;
  /** A line over the first word (复习多时少预习: why only 2 today). */
  note?: string;
}

function shuffled<T>(xs: T[]): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function startDrill(mode: Drill['mode']): void {
  if (!s) return;
  atHome = false;
  const ids = mode === 'preview' ? pickPreview(s) : pickDrill(s, rng, DRILL.size, now(s), missedList());
  if (!ids.length) return home(mode === 'preview' ? '现在这一区没有还没见过的新词可以预习了。去电脑上往下一区走，或者先刷学过的词。' : '现在没有能刷的词：学过的词要么今天在句子里复习，要么还没学过。先做「今天这一组」。');
  const passes: Drill['passes'] = mode === 'preview' ? [0, 1, 2] : [1, 2];
  drillStep({ mode, ids, pass: passes[0], passes, at: 0, order2: shuffled(ids), p1: {}, p2: {}, counted: [] });
}

/** The pass after `p` in this drill, or null when it was the last. */
function passAfter(d: Drill): 0 | 1 | 2 | null {
  const i = d.passes.indexOf(d.pass);
  return i >= 0 && i + 1 < d.passes.length ? d.passes[i + 1] : null;
}

/** 新词预习, first look. 先猜后看 (手机复习页教学评估 8): an example sentence first, the word in bold and no Chinese,
 *  its meaning guessed out of three (a wrong guess goes on just the same: guessing first, then seeing, sticks better);
 *  then the word with its meaning, sound and the sentence's Chinese. A word without a sentence is shown at once. */
function previewCard(d: Drill): void {
  const id = d.ids[d.at];
  const g = previewGuess(id, rng);
  if (!g) return previewShow(d, exampleOf(id, rng));
  const pos = `${d.onDone ? '今天这一组 · ' : ''}新词预习 · 先猜 ${d.at + 1} / ${d.ids.length}`;
  const pickOne = (o: string) => previewShow(d, { de: g.de, zh: g.zh }, o);
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('p.m-muted', pos),
      d.note && d.at === 0 ? h('p.m-hint', d.note) : '',
      h('p.m-prompt', '猜猜加粗的词是什么意思'),
      h('div.m-card', h('div.m-say', speechAvailable() ? h('button.m-speak', { type: 'button', 'aria-label': '朗读', onclick: () => say(g.de, true) }, '🔊') : '', h('p', ...g.segs.map((x) => (x.mark ? h('b.m-mark', x.t) : x.t))))),
      h('div.m-guess', ...g.options.map((o) => h('button.m-btn', { onclick: () => pickOne(o) }, o))),
      h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
    ),
  );
  say(g.de, true);
}

/** 新词预习: the word with its meaning, sound and one example sentence (after the guess, when there was one). */
function previewShow(d: Drill, ex: { de: string; zh: string } | null, guess?: string): void {
  const id = d.ids[d.at];
  const w = WORD_BY_ID[id];
  const after = passAfter(d);
  const verdict = guess === undefined ? '' : guess === w.zh ? h('p', h('b', '✓ 猜对了')) : h('p', `你猜的是「${guess}」，它的意思是「${w.zh}」。`);
  const nb = h('button.m-btn.m-primary', { onclick: () => drillStep({ ...d, at: d.at + 1 }) }, d.at + 1 < d.ids.length ? '下一个' : after === 1 ? '开始补元音' : '开始听写');
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('p.m-muted', `${d.onDone ? '今天这一组 · ' : ''}新词预习 · 先认识 ${d.at + 1} / ${d.ids.length}`),
      guess === undefined && d.note && d.at === 0 ? h('p.m-hint', d.note) : '',
      verdict ? h(`div.m-card.${guess === w.zh ? 'm-ok' : 'm-no'}`, verdict) : '',
      h('div.m-card', h('div.m-say.m-big', speechAvailable() ? h('button.m-speak', { type: 'button', 'aria-label': '朗读', onclick: () => say(fullForm(w), true, ex?.de) }, '🔊') : '', h('b', fullForm(w))), h('p', zhWithPos(w)), w.pl ? h('p.m-muted', `复数：die ${w.pl}`) : '', ex ? sayLine(ex.de, 'p') : '', ex ? h('p.m-muted', ex.zh) : ''),
      voiceLine(),
      h('div.m-row', nb, h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
    ),
  );
  // 1.0.54 (Lucas 2026-12-09): the word, then its example, without a second tap.
  say(fullForm(w), true, ex?.de);
  nb.focus();
}

function drillStep(d: Drill): void {
  if (!s) return;
  const list = d.pass === 2 ? d.order2 : d.ids;
  if (d.at >= list.length) {
    const after = passAfter(d);
    if (after !== null) return drillStep({ ...d, pass: after, at: 0 });
    return d.onDone ? d.onDone(d) : drillSummary(d);
  }
  if (d.pass === 0) return previewCard(d);
  const id = list[d.at];
  const w = WORD_BY_ID[id];
  const input = h('input.m-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: d.pass === 1 ? '打出整个词' : w.art ? 'der / die / das + 名词' : '听到的词' }) as HTMLInputElement;
  const fb = h('div');
  let done = false;
  let goOn: (() => void) | null = null;
  const go = (text: string) => {
    if (done) return;
    done = true;
    const v = d.pass === 1 ? { ...gradeVowels(text, w), notes: [] as string[] } : gradeDictation(text, w);
    (d.pass === 1 ? d.p1 : d.p2)[id] = v.ok;
    // 单词复习: both passes right takes a 「没记住」 word off this phone's list.
    if (d.mode === 'review' && d.pass === 2 && v.ok && d.p1[id]) dropMissed(id);
    // 新词预习: once the dictation is done the word counts as previewed (the game then opens its first fight with the writing).
    if (d.mode === 'preview' && d.pass === 2 && !d.counted.includes(id)) {
      saveAnswer(id, 'preview');
      d.counted.push(id);
    }
    say(fullForm(w));
    let moved = false;
    goOn = () => {
      if (moved) return;
      moved = true;
      drillStep({ ...d, at: d.at + 1 });
    };
    const nb = h('button.m-btn.m-primary', { ...keepFocus(), onclick: () => goOn?.() }, '下一个 ⏎');
    clear(fb).append(
      h(`div.m-card.${v.ok ? 'm-ok' : 'm-no'}`, h('b', v.ok ? `✓ ${fullForm(w)}` : `✗ 正确：${fullForm(w)}`), !v.ok ? h('p', `你写的：${text || '（空）'}`) : '', ...v.notes.filter((n) => !n.includes(fullForm(w))).map((n) => h('p.m-muted', n))),
      h('div.m-row', nb),
      voiceLine(),
    );
    input.readOnly = true;
    if (v.ok) window.setTimeout(() => document.body.contains(nb) && goOn?.(), 900);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (goOn) goOn();
    else if (input.value.trim()) go(input.value);
  });
  const replay = h('button.m-btn', { type: 'button', ...keepFocus(), onclick: () => say(fullForm(w), true) }, '🔊 再听一遍');
  const label = d.onDone ? '今天这一组 · 新词预习 · 听写' : `${d.mode === 'preview' ? '新词预习 · ' : ''}${d.pass === 1 ? '第一遍 · 补元音' : '第二遍 · 听写'}`;
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('p.m-muted', `${label} ${d.at + 1} / ${list.length}`),
      h('p.m-prompt', zhWithPos(w)),
      d.pass === 1 ? h('div.m-focus.m-mono', vowelMask(w)) : h('div.m-row', replay),
      input,
      keys(input),
      h('div.m-row', h('button.m-btn.m-primary', { ...keepFocus(), onclick: () => input.value.trim() && go(input.value) }, '写'), h('button.m-btn', { ...keepFocus(), onclick: () => go('') }, '不会'), h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
      fb,
    ),
  );
  if (d.pass === 2) say(fullForm(w), true);
  input.focus();
}

function drillSummary(d: Drill): void {
  if (!s) return;
  atHome = true;
  const both = d.ids.filter((id) => d.p1[id] && d.p2[id]).length;
  const rows = d.ids.map((id) => {
    const w = WORD_BY_ID[id];
    const ex = exampleOf(id, rng);
    const mark = (x: boolean | undefined) => (x ? '✓' : '✗');
    return h(
      'div.m-card',
      h('div.m-say', speechAvailable() ? h('button.m-speak', { type: 'button', onclick: () => say(fullForm(w), true) }, '🔊') : '', h('b', `${fullForm(w)}`), h('span.m-muted', ` ${w.zh} · 补元音 ${mark(d.p1[id])} 听写 ${mark(d.p2[id])}`)),
      ex ? sayLine(ex.de, 'p') : '',
      ex ? h('p.m-muted', ex.zh) : '',
    );
  });
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h(
        'div.m-card.m-ok',
        h('b', `这一组${d.mode === 'preview' ? '预习' : '刷'}完了：两遍都对 ${both} / ${d.ids.length}`),
        d.mode === 'preview' ? h('p.m-muted', '回到游戏里第一次遇到这些词时直接写，不用再看「先认识它」那一页。没写对也没关系，游戏里会给提示。') : h('p.m-muted', '只是练习，不改复习时间。'),
      ),
      h('p.m-muted', '每个词配一句游戏里的例句，点 🔊 听。'),
      ...rows,
      h('div.m-row', h('button.m-btn.m-primary', { onclick: () => startDrill(d.mode) }, '再来一组'), h('button.m-btn.m-ghost', { onclick: () => home() }, '回首页')),
      syncLine,
    ),
  );
  drawSync();
  window.scrollTo(0, 0);
}

// ---- boot -------------------------------------------------------------------------------------------------------
/** 新版本自动刷新 (1.0.30): on the home screen (or the login / loading screen), never in a round. Answers are kept
 *  one by one in the queue, so only the round in progress would be lost. */
let atHome = true;
watchVersion({ current: VERSION, when: '回到首页时', again: '网太慢，这次没换过来。点「现在刷新」再试，或者下次打开时自动换上。', safe: () => atHome, save: () => flushQueue() });

function registerWorker(): void {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http') || location.hostname === 'localhost') return;
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => {
      const files = [location.href, ...performance.getEntriesByType('resource').map((e) => e.name)];
      reg.active?.postMessage({ cache: files });
    })
    .catch(() => undefined);
}

async function boot(): Promise<void> {
  app.textContent = '正在连接…';
  registerWorker();
  const kept = await lastSave();
  await initCloud(true, !!kept && kept.uid === storedUid());
  // Still stored without a session: it has run out and the server didn't renew it (yet). Turned down, it is gone.
  const id = cloud.session?.user.id ?? storedUid();
  const copy = kept && (id ? kept.uid === id : !navigator.onLine) ? kept : null;
  if (!id && !copy) {
    const box = h('div.m-card');
    clear(app).append(h('header.m-head', h('div', h('b', '失语纪元'), h('small', ' · 手机复习'))), h('main.m-main', h('p', '用游戏的账号登录。'), box));
    loginView(box, () => location.reload());
    return;
  }
  app.textContent = '正在读取存档…';
  const got = cloud.session && (await bootReach()) ? await readCloud(copy ? 8000 : 30_000) : null;
  cut = !got;
  offline = !got && !!copy;
  const use = got ?? copy ?? '连不上网，这台手机上也还没有存过进度。连上以后这里会自己继续；打开过一次以后，没网时也能用。';
  const why = typeof use === 'string' ? use : take(use.raw, use.rows);
  if (why) stuck(why, !got);
  else {
    home();
    void flushQueue();
  }
  window.setInterval(() => void catchUp(), 10_000);
  window.addEventListener('online', () => void catchUp());
  document.addEventListener('visibilitychange', () => void catchUp());
  onAnswer(() => cut && void catchUp(true));
}

void boot();
