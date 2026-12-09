// 手机复习页 /m (Lucas 2026-11-28 选方案 1, 游戏设计 三「手机复习页」): the bonfire's 抽查和复习 on a phone, plus an own
// sentence graded by the AI for due 语境复习 words. It reads the cloud save and NEVER writes it (no save(), no push()):
// every answer is one row in review_log, which the game on the computer folds into the save. Its own rows that the
// computer has not folded yet are laid over the save here with the same rules, so a word never comes twice.

import './mobile.css';
import { startCamp, CAMP } from '../core/campCheck';
import { gradeQuestion, reviewQuestion, type Battle, type Question } from '../core/combat';
import { gradeCompose } from '../core/aiPractice';
import { applyReviewEvent, foldReviews, mobileSeq, stillOpen, type ReviewEvent, type ReviewResult } from '../core/mobileReview';
import { isPlaced } from '../core/placement';
import { contextDue, contextDueWords, gapZh } from '../core/srs';
import { dayKey, LEXICON, migrate, now, todayLog, type GameState } from '../core/state';
import { emberProgress, inbox, nextLetter, POST, postOpen } from '../core/post';
import { studyTotals } from '../core/studyLog';
import { AI_TUTOR, aiGrade, knownWords } from '../net/aiTutor';
import { gradeLines } from '../core/aiVerdict';
import { cloud, flushPlay, initCloud, notePlayMinute, sb, signOut } from '../net/cloud';
import { addReview, reviewsSince } from '../net/reviewLog';
import { loginView } from '../ui/account';
import { clear, h, umlautButtons } from '../ui/dom';
import { fullForm, WORD_BY_ID, zhWithPos } from '../data/words';
import { dictationCounts, DRILL, exampleOf, gradeDictation, gradeVowels, pickDrill, pickPreview, vowelMask } from '../core/wordDrill';
import { speechAvailable } from '../game/audio';
import { VERSION } from '../version';
import { watchVersion } from '../net/updateCheck';

const app = document.getElementById('m-app')!;
const rng = Math.random;

// ---- answers not yet in review_log (offline): kept on the phone and sent later --------------------------------
interface Pending {
  word: string;
  result: ReviewResult;
  at: number;
}
const QKEY = 'wk-m-queue';
// ---- 没网也能打开 (1.0.49, Lucas 2026-12-04 选 8) ---------------------------------------------------------------
// The last account and save read online are kept on the phone (account id + nickname in localStorage, the save in the
// Cache API: it can be a few MB). Without network the page opens on that copy; answers go to the queue as before.
const LKEY = 'wk-m-last';
let offline = false;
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
const SAVE_URL = '/m/__last-save';
async function keepSave(raw: unknown, rows: ReviewEvent[]): Promise<void> {
  try {
    localStorage.setItem(LKEY, JSON.stringify({ uid: cloud.session!.user.id, nick: cloud.profile?.nickname ?? cloud.session!.user.email ?? '' }));
    const c = await caches.open('wk-m-data');
    await c.put(SAVE_URL, new Response(JSON.stringify({ uid: cloud.session!.user.id, raw, rows })));
  } catch {
    /* no cache: the page just needs network next time */
  }
}
async function lastSave(): Promise<{ raw: unknown; rows: ReviewEvent[] } | null> {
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

let flushing = false;
async function flushQueue(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    let q = readQueue();
    let sent = 0;
    while (q.length) {
      const id = await addReview(q[0].word, q[0].result, q[0].at);
      if (id === null) break; // offline: try again later; 'rejected' (refused by the server) is dropped
      q = q.slice(1);
      writeQueue(q);
      sent++;
    }
    // 1.0.49: minutes studied offline are credited by the server from these answers' times (SQL 0014; before it runs
    // the call just fails).
    if (sent) void Promise.resolve(sb.rpc('play_offline')).catch(() => undefined);
  } finally {
    flushing = false;
    drawSync();
  }
}

// ---- state ------------------------------------------------------------------------------------------------------
let s: GameState | null = null;
const syncLine = h('p.m-sync');
function drawSync(): void {
  const n = readQueue().length;
  syncLine.textContent = offline
    ? `现在没有网络，用的是上次联网时的进度${n ? `；有 ${n} 题存在手机上，联网后会自动补传` : ''}。`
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

/** No network: the copy from the last time online (answers given since then are in the queue and laid over it). */
async function loadOffline(): Promise<string | null> {
  const kept = await lastSave();
  if (!kept) return '没有网络，这台手机上也还没有存过进度。联网打开一次以后，没网时也能用。';
  offline = true;
  return finishLoad(buildState(kept.raw as { lexicon?: number }, kept.rows), kept.rows);
}

function finishLoad(st: string | GameState, rows: ReviewEvent[]): string | null {
  if (typeof st === 'string') return st;
  // Answers still on this phone: same rules, ids after everything the server has.
  const top = Math.max(mobileSeq(st), ...rows.map((r) => r.id));
  readQueue().forEach((p, i) => applyReviewEvent(st, { id: top + 1 + i, ...p }));
  s = st;
  return null;
}

async function loadSave(): Promise<string | null> {
  const id = cloud.session!.user.id;
  try {
    const { data, error } = await sb.from('saves').select('data').eq('user_id', id).maybeSingle();
    if (error) return navigator.onLine ? '读不到云存档，请检查网络后刷新。' : loadOffline();
    const raw = (data as { data?: { lexicon?: number } } | null)?.data;
    const st = buildState(raw, []);
    if (typeof st === 'string') return st;
    const rows = await reviewsSince(mobileSeq(st));
    if (rows === null) return navigator.onLine ? '读不到手机复习记录。可能是网络问题，也可能服务器还没更新（review_log 表），请稍后再试。' : loadOffline();
    void keepSave(raw, rows);
    return finishLoad(buildState(raw, rows), rows);
  } catch {
    return loadOffline();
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
  return h('div.m-keys', umlautButtons(input, UMLAUTS), h('small.m-muted', 'ae / oe / ue / ss 也算对，大小写不算错'));
}

// ---- 时长 (1.0.48, Lucas 2026-12-04 选 7): same rule as the computer. A minute counts while the page is in front and
// was touched or typed in within 2 minutes; the server (play_tick) caps it at the real time, so the computer and the
// phone open at once never count twice. It goes into 今日时长 / 总时长 / 连续天数; the save is still never written.
let lastInput = 0;
for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, () => (lastInput = Date.now()), { passive: true, capture: true });
window.setInterval(() => {
  if (cloud.session && document.visibilityState === 'visible' && Date.now() - lastInput < 120_000) notePlayMinute();
}, 60_000);
// Phones close pages without warning: report what was counted as soon as the page goes to the background.
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void flushPlay());
window.addEventListener('pagehide', () => void flushPlay());

// ---- screens ----------------------------------------------------------------------------------------------------
function header(): HTMLElement {
  const nick = cloud.profile?.nickname ?? cloud.session?.user.email ?? lastAccount()?.nick ?? '';
  return h(
    'header.m-head',
    h('div', h('b', '失语纪元'), h('small', ' · 手机复习')),
    h('button.m-link', { onclick: async () => { await signOut(); location.reload(); } }, `${nick} · 退出`),
  );
}

function home(note = ''): void {
  atHome = true;
  if (!s) return;
  const due = contextDueWords(s).filter((id) => WORD_BY_ID[id]).length;
  const placed = Object.values(s.words).filter(isPlaced).length;
  const ai = s.level >= AI_TUTOR.grade;
  const st = studyTotals(s);
  const today = todayLog(s);
  clear(app).append(
    header(),
    h(
      'main.m-main',
      note ? h('div.m-card.m-ok', note) : '',
      h('div.m-card', h('div.m-big', `${s.name} · ${s.level} 级`), h('p', `今天该复习 ${due} 个${placed ? ` · 入学测试判会、等抽查 ${placed} 个` : ''}`)),
      h(
        'div.m-card.m-stats',
        h('div', h('b', `🔥 ${st.streak}`), h('small', '连续天数')),
        h('div', h('b', String(st.known)), h('small', '确认会的词')),
        h('div', h('b', st.accuracy === null ? '—' : `${st.accuracy}%`), h('small', '正确率')),
        h('div', h('b', String(today.correct)), h('small', '今天答对')),
      ),
      pcCard(s),
      due || placed
        ? h('button.m-btn.m-primary', { onclick: () => startRound() }, `开始一组（${CAMP.round} 题）`)
        : h('p.m-muted', '今天没有要复习的词。去电脑上打几只怪，学到的词过两天就会出现在这里。'),
      h('p.m-label', '单词快刷'),
      h('div.m-row.m-two', h('button.m-btn', { onclick: () => startDrill('review') }, h('b', '单词复习'), h('small', due ? `学过的词 · 今天 ${due} 个该复习` : '学过的词 · 今天没有该复习的')), h('button.m-btn', { onclick: () => startDrill('preview') }, h('b', '新词预习'), h('small', '游戏里接下来要遇到的'))),
      h(
        'div.m-card.m-muted',
        h('p', '和篝火守火人一样：今天该复习的词先出，入学测试判会的词抽查补满。不扣血、不限时，随时退出，答过的都算数。'),
        h('p', ai ? `每组挑最多 ${MAX_COMPOSE} 个最需要的词（以前错过的、没造过句的优先），填对后再用它造一句，AI 批改，可以跳过。` : `${AI_TUTOR.grade} 级起，每组还会挑几个词让你用它造一句，AI 批改。`),
        h('p', '答错的词在这一组最后会再练一遍，这一遍只练习，不改复习时间。'),
        h('p', `单词复习：学过的词 ${DRILL.size} 个一组，第一遍看中文补元音，第二遍听读音默写（名词带冠词），最后每个词配一句例句。今天该复习的词听写写对算一次复习，其余只练习。`),
        h('p', `新词预习：游戏里接下来要遇到的 ${DRILL.size} 个新词，先看词、中文、读音和例句，再补元音、听写。回到游戏里第一次遇到它们时直接写，不出选择题；归名、升级还是在游戏里。`),
        h('p', '这里不改存档，只记下你的答案，电脑上的游戏打开时会自动并入；答过的题也算进学习记录和今天答对，在这里学习的时间算进时长。'),
      ),
      speechAvailable()
        ? h(
            'label.m-toggle',
            h('input', { type: 'checkbox', checked: ttsOn(), onchange: (e: Event) => setTts((e.target as HTMLInputElement).checked) }),
            h('span', '答完自动朗读整句（用手机自带的德语语音；随时可以点 🔊 重听）'),
          )
        : '',
      h('div.m-row.m-two', h('button.m-btn', { onclick: () => listen() }, h('b', '🎧 听着复习'), h('small', listenedToday() ? `今天听了 ${listenedToday()} 个` : '不用打字，点「记得／没记住」')), h('button.m-btn', { onclick: () => lookup() }, h('b', '🔍 查词'), h('small', '学过的词：中文、例句、读音'))),
      h('button.m-btn', { onclick: () => book() }, '📖 语法书（7 章 86 条，可以搜，带练习）'),
      syncLine,
    ),
  );
  drawSync();
}

/** 火种和信 (1.0.53): what the computer's bonfire holds for you, and how far the next ember is. */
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
  return h(
    'div.m-card',
    h('p', h('b', '电脑上在等你：'), parts.join(' · ')),
    h('p.m-muted', pr.need === null ? `今天的 ${POST.emberPerDay} 颗火种都攒到了，接着复习只是多练。` : `再干净答对 ${pr.need} 道复习题攒下一颗火种（每 ${POST.emberEvery} 道一颗，今天已攒 ${pr.gotToday}/${POST.emberPerDay}）。火种在电脑的篝火旁换铁箱，或让信使提前送信。`),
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

// ---- 查词 (1.0.49, Lucas 2026-12-04 选 10): your own words (met in the game), read-only, same words as the 图鉴 --------
function fold(x: string): string {
  return x.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}
function statusZh(id: string): string {
  const p = s!.words[id];
  if (!p) return '还没遇见';
  if (p.retired) return '已斩杀';
  if (isPlaced(p)) return '入学测试判会，等抽查';
  if (p.pend) return '明天再写一次确认';
  const st = (p.stage ?? 0) >= 3 ? '已经会了' : `学习中 · 归名 ${p.stage ?? 0}/3`;
  return contextDue(p, now(s!)) ? `${st} · 今天该复习` : st;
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
          w.pl && w.pl !== '-' ? h('p.m-muted', `复数：die ${w.pl}`) : '',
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

// ---- 听着复习 (1.0.49, Lucas 2026-12-04 选 11): the phone reads each word's example sentence, then its Chinese; you tap
// 记得 / 没记住 (or it goes on by itself after 8 s). Practice only (规则 ①): no 答对, nothing sent, the schedule stays.
// How many were heard today is counted on this phone only. 时长 counts by the usual rule (a tap within 2 minutes).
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
function listen(): void {
  if (!s) return;
  atHome = false;
  const ids = pickDrill(s, rng, LISTEN_N);
  if (!ids.length) return home('还没有学过的词可以听。先在电脑上打几只怪。');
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
        missed.length ? h('p.m-label', '没记住的') : '',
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
    const show = h('div.m-card.m-listen', h('div.m-big', fullForm(w)), ex ? h('p', ex.de) : '', h('p.m-muted', ex ? ex.zh : w.zh));
    const next = (ok: boolean) => {
      if (my !== token) return;
      noteListened();
      if (!ok) missed.push(id);
      i++;
      step();
    };
    clear(app).append(
      header(),
      h(
        'main.m-main',
        h('p.m-muted', `听着复习 ${i + 1} / ${ids.length} · 只练习，不改复习时间`),
        show,
        voiceLine(),
        h('div.m-row', h('button.m-btn.m-primary', { onclick: () => next(true) }, '记得'), h('button.m-btn', { onclick: () => next(false) }, '没记住')),
        h('div.m-row', h('button.m-btn.m-ghost', { onclick: () => speakParts([{ text: ex?.de ?? fullForm(w), lang: 'de-DE' }], () => undefined) }, '🔊 再听'), h('button.m-btn.m-ghost', { onclick: () => ((token = -1), finish()) }, '停')),
      ),
    );
    speakParts([{ text: fullForm(w), lang: 'de-DE' }, ...(ex ? [{ text: ex.de, lang: 'de-DE' }] : []), { text: ex ? ex.zh : w.zh, lang: 'zh-CN' }], () => {
      if (my === token) timer = window.setTimeout(() => next(true), 8000);
    });
  };
  step();
}

interface Round {
  ids: string[];
  at: number;
  right: number;
  wrong: number;
  /** 造句 (Lucas 2026-11-29 按推荐): at most MAX_COMPOSE words a round get an own sentence. */
  compose: Set<string>;
  /** Words answered wrong: asked once more at the end of the round, practice only (the schedule is not touched). */
  retry: string[];
  /** Index into retry while the practice pass runs. */
  rt: number;
}

const MAX_COMPOSE = 3;

/** Which due 语境复习 words of the round write a sentence: words with past mistakes first, then words never written
 *  here, then the rest; at most MAX_COMPOSE. Only from the AI level on. */
function pickCompose(st: GameState, ids: string[]): Set<string> {
  if (st.level < AI_TUTOR.grade) return new Set();
  const done = composedSet();
  const rank = (id: string) => {
    const p = st.words[id];
    return (p && (p.wrong > 0 || p.lapsed) ? 0 : 2) + (done.has(id) ? 1 : 0);
  };
  return new Set(ids.filter((id) => !isPlaced(st.words[id])).map((id, i) => ({ id, i, r: rank(id) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, MAX_COMPOSE).map((x) => x.id));
}

function startRound(): void {
  if (!s) return;
  atHome = false;
  const run = startCamp(s, rng);
  if (!run) return home();
  next({ ids: run.ids, at: 0, right: 0, wrong: 0, compose: pickCompose(s, run.ids), retry: [], rt: 0 });
}

function next(r: Round): void {
  if (!s) return;
  while (r.at < r.ids.length) {
    const id = r.ids[r.at];
    const q = stillOpen(s, id, now(s)) ? reviewQuestion(s, id, rng) : null;
    if (q) return ask(r, q);
    r.at++;
  }
  while (r.rt < r.retry.length) {
    const q = reviewQuestion(s, r.retry[r.rt], rng);
    if (q) return ask(r, q, true);
    r.rt++;
  }
  home(`这一组做完了：对 ${r.right}，错 ${r.wrong}。`);
}

function progress(r: Round, practice = false): HTMLElement {
  if (practice) return h('p.m-muted', `再练一遍答错的词 ${Math.min(r.rt + 1, r.retry.length)} / ${r.retry.length} · 只练习，不改复习时间`);
  return h('p.m-muted', `第 ${Math.min(r.at + 1, r.ids.length)} / ${r.ids.length} 题 · 对 ${r.right} · 错 ${r.wrong}`);
}

function ask(r: Round, q: Question, practice = false): void {
  const input = h('input.m-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: q.withArticle ? 'der / die / das + 名词' : '打出空里的词' }) as HTMLInputElement;
  let zhOpen = false;
  const zhRow = h('div');
  const drawZh = () => clear(zhRow).append(q.zhHidden ? (zhOpen ? h('p.m-muted', `中文：${q.zhHidden}`) : h('button.m-link', { onclick: () => { zhOpen = true; drawZh(); } }, '看中文')) : '');
  drawZh();
  const go = (text: string) => (practice ? drill(r, q, text) : answer(r, q, text));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      e.preventDefault();
      go(input.value);
    }
  });
  clear(app).append(
    header(),
    h(
      'main.m-main',
      progress(r, practice),
      h('p.m-prompt', practice ? q.prompt.replace(/^[^：]*：/, '再练一遍：') : q.prompt),
      h('div.m-focus', q.focus),
      q.formHint ? h('p.m-hint', `提示：${q.formHint}`) : '',
      q.defHint ? h('p.m-hint.m-mono', q.defHint) : '',
      zhRow,
      input,
      keys(input),
      h('div.m-row', h('button.m-btn.m-primary', { onclick: () => input.value.trim() && go(input.value) }, '写'), h('button.m-btn', { onclick: () => go('') }, '不会'), h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
    ),
  );
  input.focus();
}

function answer(r: Round, q: Question, text: string): void {
  if (!s) return;
  const id = q.review!;
  const w = WORD_BY_ID[id];
  const v = gradeQuestion(s, null as unknown as Battle, q, text);
  const placed = isPlaced(s.words[id]);
  say(q.full ?? fullForm(w));
  if (v.ok && !placed && r.compose.has(id)) return compose(r, q, 0);
  if (!v.ok) r.retry.push(id);
  record(r, id, v.ok ? 'clean' : 'wrong', [
    v.ok ? h('b', placed ? `✓ 抽查 · ${fullForm(w)}：确认会了，已斩杀` : `✓ 复习 · ${fullForm(w)}`) : h('b', `没答上：${fullForm(w)}${placed ? '，会作为复习怪回到游戏里' : '，忘了，要重新打：会作为复习怪回到游戏里'}`),
    !v.ok ? h('p', `你写的：${text || '（空）'}`) : '',
    !v.ok ? h('p', h('b', `正确答案：${q.answer ?? ''}`)) : '',
    q.full ? sayLine(q.full) : sayLine(fullForm(w)),
    ...v.notes.filter((n) => !(q.answer && n.includes(q.answer)) && !(q.full && n.includes(q.full))).map((n) => h('p.m-muted', n)),
  ]);
}

/** The practice pass: graded, shown, never recorded. */
function drill(r: Round, q: Question, text: string): void {
  if (!s) return;
  const w = WORD_BY_ID[q.review!];
  const v = gradeQuestion(s, null as unknown as Battle, q, text);
  say(q.full ?? fullForm(w));
  r.rt++;
  const btn = h('button.m-btn.m-primary', { onclick: () => next(r) }, r.rt < r.retry.length ? '下一题' : '做完了');
  clear(app).append(
    header(),
    h(
      'main.m-main',
      progress({ ...r, rt: r.rt - 1 }, true),
      h(`div.m-card.${v.ok ? 'm-ok' : 'm-no'}`, h('b', v.ok ? `✓ 这次写对了：${fullForm(w)}` : `还是没写对：${fullForm(w)}`), !v.ok ? h('p', h('b', `正确答案：${q.answer ?? ''}`)) : '', sayLine(q.full ?? fullForm(w))),
      voiceLine(),
      h('div.m-row', btn, h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
    ),
  );
  btn.focus();
}

/** Fill-in right on a due 语境复习 word: now an own sentence. Right = clean; wrong after one fix = shaky. */
function compose(r: Round, q: Question, tries: number, lines: HTMLElement[] = [], draft = ''): void {
  if (!s) return;
  const w = WORD_BY_ID[q.review!];
  const name = w.art ? `${w.art} ${w.de}` : w.de;
  const box = h('textarea.m-input', { rows: 3, autocapitalize: 'sentences', spellcheck: 'false', placeholder: `用 ${name} 写一句话` }) as HTMLTextAreaElement;
  box.value = draft;
  const msg = h('p.m-hint');
  let busy = false;
  const send = async () => {
    if (busy) return;
    const text = box.value.trim();
    const pre = gradeCompose(text, w);
    if (!pre.ok) return void (msg.textContent = pre.notes.join('；') || '再看看这句。');
    msg.textContent = 'AI 批改中…';
    // 1.0.48: while the AI grades, 跳过造句 is off too (a tap there used to record the word twice and skip the next one).
    busy = btn.disabled = skip.disabled = true;
    const g = await aiGrade(text, w, `用 ${name}（${w.zh}）写一句话`, s!.level, knownWords(s!));
    busy = btn.disabled = skip.disabled = false;
    if ('error' in g) {
      const why = g.error === 'quota' ? '今天的 AI 次数用完了' : g.error === 'login' ? '登录过期了' : 'AI 暂时不可用';
      return record(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)}`), h('p.m-muted', `${why}，这题按填空算。`)]);
    }
    const out = gradeLines(g, text).map((l) => h('p', l.text));
    markComposed(w.id);
    if (g.ok) return record(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)} · 造句对了`), sayLine(text, 'p'), ...out]);
    if (tries >= 1) return record(r, w.id, 'shaky', [h('b', `复习算勉强通过：${fullForm(w)}`), h('p', `你写的：${text}`), ...out, h('p.m-muted', '填空对了，造句还有问题：这个词会复习得勤一点，不算忘了。')]);
    compose(r, q, tries + 1, [h('p', `你写的：${text}`), ...out, h('p.m-muted', '改一改再交一次。')], text);
  };
  const btn = h('button.m-btn.m-primary', { onclick: () => void send() }, tries ? '再交一次' : '交给 AI 批改') as HTMLButtonElement;
  const skip = h('button.m-btn', { onclick: () => !busy && record(r, w.id, 'clean', [h('b', `✓ 复习 · ${fullForm(w)}`), h('p.m-muted', '跳过造句，按填空算。')]) }, '跳过造句') as HTMLButtonElement;
  clear(app).append(
    header(),
    h(
      'main.m-main',
      progress(r),
      h('div.m-card.m-ok', h('b', `✓ 填对了：${fullForm(w)}`), sayLine(q.full ?? fullForm(w))),
      voiceLine(),
      ...(lines.length ? [h('div.m-card.m-no', ...lines)] : []),
      h('p.m-prompt', `现在用 ${name}（${w.zh}）自己造一句。`),
      box,
      keys(box),
      msg,
      h('div.m-row', btn, skip),
    ),
  );
  box.focus();
}

/** One answer that counts: laid over the save here at once, queued for review_log (the computer folds it in). */
function saveAnswer(id: string, result: ReviewResult) {
  const at = now(s!);
  const res = applyReviewEvent(s!, { id: Number.MAX_SAFE_INTEGER, word: id, result, at } as ReviewEvent);
  writeQueue([...readQueue(), { word: id, result, at }]);
  void flushQueue();
  return res;
}

function record(r: Round, id: string, result: ReviewResult, lines: Array<HTMLElement | string>): void {
  if (!s) return;
  const res = saveAnswer(id, result);
  if (result === 'wrong') r.wrong++;
  else r.right++;
  r.at++;
  const nextLine = res && !res.placed && result !== 'wrong' ? (res.next ? `下次复习：${gapZh(res.next)}` : '这个词以后不用再复习了') : '';
  const btn = h('button.m-btn.m-primary', { onclick: () => next(r) }, '下一题');
  clear(app).append(header(), h('main.m-main', progress({ ...r, at: r.at - 1 }), h(`div.m-card.${result === 'wrong' ? 'm-no' : 'm-ok'}`, ...lines, nextLine ? h('p.m-muted', nextLine) : ''), voiceLine(), h('div.m-row', btn, h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')), syncLine));
  drawSync();
  btn.focus();
}

// ---- 单词快刷 (Lucas 2026-11-30 按推荐): 补元音 → 听写 → 例句回顾 --------------------------------------------------
interface Drill {
  mode: 'review' | 'preview';
  ids: string[];
  /** 0 = 新词预习's first look (word, meaning, sound, example), 1 = 补元音, 2 = 听写. */
  pass: 0 | 1 | 2;
  at: number;
  order2: string[];
  p1: Record<string, boolean>;
  p2: Record<string, boolean>;
  counted: string[];
}

function startDrill(mode: Drill['mode']): void {
  if (!s) return;
  atHome = false;
  const ids = mode === 'preview' ? pickPreview(s) : pickDrill(s, rng);
  if (!ids.length) return home(mode === 'preview' ? '现在这一区没有还没见过的新词可以预习了。去电脑上往下一区走，或者先刷学过的词。' : '还没有学过的词可以刷。先在电脑上打几只怪。');
  const order2 = [...ids];
  for (let i = order2.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order2[i], order2[j]] = [order2[j], order2[i]];
  }
  drillStep({ mode, ids, pass: mode === 'preview' ? 0 : 1, at: 0, order2, p1: {}, p2: {}, counted: [] });
}

/** 新词预习, first look: one word at a time with its meaning, sound and one example sentence. */
function previewCard(d: Drill): void {
  const id = d.ids[d.at];
  const w = WORD_BY_ID[id];
  const ex = exampleOf(id, rng);
  const nb = h('button.m-btn.m-primary', { onclick: () => drillStep({ ...d, at: d.at + 1 }) }, d.at + 1 < d.ids.length ? '下一个' : '开始补元音');
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('p.m-muted', `新词预习 · 先认识 ${d.at + 1} / ${d.ids.length}`),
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
    if (d.pass < 2) return drillStep({ ...d, pass: d.pass === 0 ? 1 : 2, at: 0 });
    return drillSummary(d);
  }
  if (d.pass === 0) return previewCard(d);
  const id = list[d.at];
  const w = WORD_BY_ID[id];
  const input = h('input.m-input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: d.pass === 1 ? '打出整个词' : w.art ? 'der / die / das + 名词' : '听到的词' }) as HTMLInputElement;
  const fb = h('div');
  let done = false;
  const go = (text: string) => {
    if (done) return;
    done = true;
    const v = d.pass === 1 ? { ...gradeVowels(text, w), notes: [] as string[] } : gradeDictation(text, w);
    (d.pass === 1 ? d.p1 : d.p2)[id] = v.ok;
    let counted = false;
    if (d.mode === 'review' && d.pass === 2 && v.ok && dictationCounts(s!, id)) {
      saveAnswer(id, 'clean');
      d.counted.push(id);
      counted = true;
    }
    // 新词预习: once the dictation is done the word counts as previewed (the game then opens its first fight with the writing).
    if (d.mode === 'preview' && d.pass === 2 && !d.counted.includes(id)) {
      saveAnswer(id, 'preview');
      d.counted.push(id);
    }
    say(fullForm(w));
    const next = () => drillStep({ ...d, at: d.at + 1 });
    const nb = h('button.m-btn.m-primary', { onclick: next }, '下一个');
    clear(fb).append(
      h(`div.m-card.${v.ok ? 'm-ok' : 'm-no'}`, h('b', v.ok ? `✓ ${fullForm(w)}` : `✗ 正确：${fullForm(w)}`), !v.ok ? h('p', `你写的：${text || '（空）'}`) : '', ...v.notes.filter((n) => !n.includes(fullForm(w))).map((n) => h('p.m-muted', n)), counted ? h('p.m-muted', '这个词今天该复习，算一次复习。') : ''),
      h('div.m-row', nb),
      voiceLine(),
    );
    input.disabled = true;
    if (v.ok) window.setTimeout(() => document.body.contains(nb) && next(), 900);
    else nb.focus();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      e.preventDefault();
      go(input.value);
    }
  });
  const replay = h('button.m-btn', { type: 'button', onclick: () => say(fullForm(w), true) }, '🔊 再听一遍');
  clear(app).append(
    header(),
    h(
      'main.m-main',
      h('p.m-muted', `${d.mode === 'preview' ? '新词预习 · ' : ''}${d.pass === 1 ? '第一遍 · 补元音' : '第二遍 · 听写'} ${d.at + 1} / ${list.length}`),
      h('p.m-prompt', zhWithPos(w)),
      d.pass === 1 ? h('div.m-focus.m-mono', vowelMask(w)) : h('div.m-row', replay),
      input,
      keys(input),
      h('div.m-row', h('button.m-btn.m-primary', { onclick: () => input.value.trim() && go(input.value) }, '写'), h('button.m-btn', { onclick: () => go('') }, '不会'), h('button.m-btn.m-ghost', { onclick: () => home() }, '退出')),
      fb,
    ),
  );
  if (d.pass === 2) say(fullForm(w), true);
  input.focus();
}

function drillSummary(d: Drill): void {
  if (!s) return;
  const both = d.ids.filter((id) => d.p1[id] && d.p2[id]).length;
  const rows = d.ids.map((id) => {
    const w = WORD_BY_ID[id];
    const ex = exampleOf(id, rng);
    const mark = (x: boolean | undefined) => (x ? '✓' : '✗');
    return h(
      'div.m-card',
      h('div.m-say', speechAvailable() ? h('button.m-speak', { type: 'button', onclick: () => say(fullForm(w), true) }, '🔊') : '', h('b', `${fullForm(w)}`), h('span.m-muted', ` ${w.zh} · 补元音 ${mark(d.p1[id])} 听写 ${mark(d.p2[id])}${d.mode === 'review' && d.counted.includes(id) ? ' · 算复习' : ''}`)),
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
        d.mode === 'preview'
          ? h('p.m-muted', '回到游戏里第一次遇到这些词时直接写，不出选择题。没写对也没关系，游戏里会给提示。')
          : d.counted.length
            ? h('p.m-muted', `其中 ${d.counted.length} 个今天该复习的词算了复习，电脑上的游戏会并入。`)
            : '',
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
watchVersion({ current: VERSION, when: '回到首页时', safe: () => atHome, save: () => flushQueue() });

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
  await initCloud();
  if (!cloud.session && !navigator.onLine && lastAccount()) {
    const err = await loadOffline();
    if (err) {
      clear(app).append(h('main.m-main', h('div.m-card.m-no', err), h('button.m-btn', { onclick: () => location.reload() }, '刷新')));
      return;
    }
    home();
    // Back online: reload on the home screen to sign in again and send the queue.
    window.addEventListener('online', () => atHome && location.reload());
    return;
  }
  if (!cloud.session) {
    const box = h('div.m-card');
    clear(app).append(h('header.m-head', h('div', h('b', '失语纪元'), h('small', ' · 手机复习'))), h('main.m-main', h('p', '用游戏的账号登录。'), box));
    loginView(box, () => location.reload());
    return;
  }
  app.textContent = '正在读取存档…';
  const err = await loadSave();
  if (err) {
    clear(app).append(header(), h('main.m-main', h('div.m-card.m-no', err), h('button.m-btn', { onclick: () => location.reload() }, '刷新')));
    return;
  }
  home();
  void flushQueue();
  window.addEventListener('online', () => {
    if (offline && atHome) return location.reload(); // opened offline: read the fresh save
    void flushQueue();
  });
}

void boot();
