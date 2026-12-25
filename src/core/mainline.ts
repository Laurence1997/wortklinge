// 学习主线 (1.0.31, 游戏设计 十一「学习主线」): progress, rewards and the 收尾 / 直接验收 runs. Everything here is read
// off what the player already did (word progress, grammar answers, boss flags, the trial); the only new save data is
// `s.main` (optional; absent = nothing yet). It never locks anything: tasks only say what to learn next.
//
// A scene task is ready once every 必会词 (Goethe A1 list) of its scenes is 达标: a noun / verb / adjective written
// right once (会写 ≥ 1, retired or 推定会), a modal particle (doch, ja, mal …) recognised once. It then waits for its
// 收尾 (three questions: hear one, fill a chunk, put a sentence together; the chapter's last task has a short talk
// instead). Grammar, boss and trial tasks finish by themselves. 直接验收 (6 questions, 5 right) finishes any scene or
// grammar task at once. The first look at a save ticks every task already met, without 收尾 and with one summary line.

import { MAIN_A1, MAIN_CHAPTERS, MAIN_REGION_TITLE, type MainTask, type TalkLine } from '../data/mainline';
import { SCENE_BY_ID, SCENES } from '../data/world';
import { WORD_BY_ID } from '../data/words';
import { flat } from './askOrder';
import { CONFIG, xpToNext } from './config';
import { EXAMPLES, parse } from './cloze';
import { gradeQuestion, gramQuestion, reviewQuestion, type Battle, type Question } from './combat';
import { normalize } from './grading';
import { gramTaskOf } from './gram/hook';
import { prepBlankTask } from './gram/prepBlank';
import type { GramSys } from './gram/task';
import { isPlaced, regionFor } from './placement';
import { pick, shuffle, type Rng } from './rng';
import { sceneProgress, sceneState } from './sceneProgress';
import { contextDueWords } from './srs';
import { stagePassed } from './stages';
import { addGearKill, addXp, type GameState, type LevelUpResult } from './state';
import type { Word } from './types';
import { orderTask } from './writing';

export const MAIN = {
  /** XP per finished task, as a share of the current level. */
  xpShare: 0.03,
  /** 收尾: right answers that pass, and the most questions before it stops for now. */
  finaleNeed: 2,
  finaleMax: 9,
  /** 直接验收: questions and right answers to pass. */
  checkN: 6,
  checkNeed: 5,
  /** 支线: gold (in kills of the current level) and shards for a scene whose words were all met. */
  sideKills: 3,
  sideShards: 1,
};

export interface MainSave {
  /** Task id → time finished. */
  done: Record<string, number>;
  /** Task id → time it became the current task (for the 用时 record). */
  start?: Record<string, number>;
  /** Task id → time its 收尾 was announced (so the toast comes once). */
  told?: Record<string, number>;
  /** Grammar key → right answers since 1.0.31. */
  g: Record<string, number>;
  /** Chapters whose iron chest was paid. */
  ch?: number[];
  /** 支线: scene id → time all its words were met. */
  side?: Record<string, number>;
  /** Set once the first look at the save is done. */
  init?: number;
}

const PARTICLES = new Set(['mal', 'so', 'ja', 'doch', 'denn', 'also', 'schon', 'eben', 'halt', 'wohl', 'eigentlich', 'etwa', 'dabei', 'daran', 'dazu', 'her', 'hin']);

export const MAIN_TASKS: MainTask[] = MAIN_A1;
export const MAIN_BY_ID: Record<string, MainTask> = Object.fromEntries(MAIN_TASKS.map((t) => [t.id, t]));

function save(s: GameState): MainSave {
  return (s.main ??= { done: {}, g: {} });
}

const mustCache = new Map<string, string[]>();
/** The 必会词 of a scene task (Goethe A1 list words of its scenes, in scene order). */
export function mustWords(t: MainTask): string[] {
  let ids = mustCache.get(t.id);
  if (!ids) {
    ids = [];
    for (const sc of t.scenes ?? [])
      for (const id of SCENE_BY_ID[sc]?.words ?? []) {
        const w = WORD_BY_ID[id];
        if (w && w.goethe === 'A1' && !w.tutorial && w.family !== 'truhe' && !ids.includes(id)) ids.push(id);
      }
    mustCache.set(t.id, ids);
  }
  return ids;
}

/** Recognising it is enough (modal particles and the like): A1 doesn't ask you to write them into a gap. */
export function receptiveOnly(w: Word): boolean {
  return PARTICLES.has(w.de.toLowerCase());
}

/** 达标: written right once (会写, retired or 推定会); a particle only needs to be recognised once. */
export function wordMet(s: GameState, id: string): boolean {
  const p = s.words[id];
  if (!p) return false;
  if (p.retired || isPlaced(p) || (p.write ?? 0) >= 1) return true;
  const w = WORD_BY_ID[id];
  return !!w && receptiveOnly(w) && ((p.read ?? 0) >= 1 || p.correct >= 1);
}

export interface TaskProgress {
  have: number;
  need: number;
  /** The task's own condition is met (a scene task still owes its 收尾). */
  ready: boolean;
  /** 「必会词 5/12」, 「答对 2/5」, 「还没打」… */
  text: string;
}

export function taskProgress(s: GameState, t: MainTask): TaskProgress {
  if (t.kind === 'scene') {
    const ids = mustWords(t);
    const have = ids.filter((id) => wordMet(s, id)).length;
    return { have, need: ids.length, ready: have >= ids.length, text: `必会词 ${have}/${ids.length}` };
  }
  if (t.kind === 'gram') {
    const need = t.need ?? 5;
    const have = Math.min(need, (t.gram ?? []).reduce((a, k) => a + (save(s).g[k] ?? 0), 0));
    const late = (t.lv ?? 0) > s.level;
    return { have, need, ready: have >= need, text: late ? `${t.lv} 级起出题` : `答对 ${have}/${need}` };
  }
  if (t.kind === 'boss') {
    const ok = !!s.flags[t.flag!];
    return { have: ok ? 1 : 0, need: 1, ready: ok, text: ok ? '已打败' : `首领（约 ${t.bossLv} 级）` };
  }
  const ok = stagePassed(s.flags, 'A1');
  return { have: ok ? 1 : 0, need: 1, ready: ok, text: ok ? '已通过' : '30 级起可考' };
}

export const isDone = (s: GameState, t: MainTask): boolean => !!s.main?.done[t.id];

/** Can't be done yet only because of the level (grammar not asked yet): skipped by 「当前任务」. */
function waiting(s: GameState, t: MainTask): boolean {
  return t.kind === 'gram' && (t.lv ?? 0) > s.level;
}

/** 1.0.52 (试玩 12-04, Lucas 选 1): the 入学测试 put you past it. Placed above 30: the whole A1 line; placed lower:
 *  the chapters of the regions below the one you start in. Not done and not paid: the tracker just leaves them out,
 *  and the full list (展开整条主线) still has them for anyone who wants to go back. */
export function placedPast(s: GameState, t: MainTask): boolean {
  const lv = s.placement?.level ?? 0;
  if (lv <= 1) return false;
  if (lv > 30) return true;
  return chapterOf(t).region < regionFor(lv);
}

/** The task to show in the tracker: the first one not done, leaving out grammar not asked at this level yet. */
export function currentTask(s: GameState): MainTask | null {
  return MAIN_TASKS.find((t) => !isDone(s, t) && !waiting(s, t) && !placedPast(s, t)) ?? null;
}

/** The current task and the next `n` after it (not done, in order). */
export function upcoming(s: GameState, n = 2): MainTask[] {
  const cur = currentTask(s);
  if (!cur) return [];
  const i = MAIN_TASKS.indexOf(cur);
  return [cur, ...MAIN_TASKS.slice(i + 1).filter((t) => !isDone(s, t) && !placedPast(s, t)).slice(0, n)];
}

export function chapterOf(t: MainTask) {
  return MAIN_CHAPTERS.find((c) => c.ch === t.ch)!;
}
export const chapterTasks = (ch: number): MainTask[] => MAIN_TASKS.filter((t) => t.ch === ch);

/** The words to mark ★: the current scene task's 必会词 not 达标 yet. */
export function starWords(s: GameState): Set<string> {
  if (s.settings?.mainStar === false) return new Set();
  const t = currentTask(s);
  if (!t || t.kind !== 'scene') return new Set();
  return new Set(mustWords(t).filter((id) => !wordMet(s, id)));
}

/** Every 必会词 of the A1 line (the wordbook's ★ filter). */
let allMust: Set<string> | null = null;
export function isMust(id: string): boolean {
  if (!allMust) allMust = new Set(MAIN_TASKS.flatMap((t) => (t.kind === 'scene' ? mustWords(t) : [])));
  return allMust.has(id);
}

/** The scene of the current task to walk to: the first of its scenes with a 必会词 not 达标 yet. */
export function targetScene(s: GameState): string | null {
  const t = currentTask(s);
  if (!t || t.kind !== 'scene') return null;
  for (const sc of t.scenes ?? []) if ((SCENE_BY_ID[sc]?.words ?? []).some((id) => mustWords(t).includes(id) && !wordMet(s, id))) return sc;
  return t.scenes?.[0] ?? null;
}

/** The current task's scenes that still have a 必会词 not 达标 (★ on the route map). */
export function mainStarScenes(s: GameState): Set<string> {
  const t = currentTask(s);
  if (!t || t.kind !== 'scene' || s.settings?.mainStar === false) return new Set();
  const left = new Set(mustWords(t).filter((id) => !wordMet(s, id)));
  return new Set((t.scenes ?? []).filter((sc) => (SCENE_BY_ID[sc]?.words ?? []).some((id) => left.has(id))));
}

/** The main-line scene task a scene belongs to (A1 regions only). */
export function mainTaskOfScene(scene: string): MainTask | null {
  return MAIN_TASKS.find((t) => t.scenes?.includes(scene)) ?? null;
}

/** A grammar point of a task was answered (any battle question). */
export function noteMainGram(s: GameState, key: string, ok: boolean): void {
  if (!ok) return;
  const g = save(s).g;
  g[key] = Math.min(999, (g[key] ?? 0) + 1);
}

export interface MainTick {
  /** First look at this save: how many tasks were ticked at once. */
  backfill?: number;
  /** Tasks finished now (grammar, boss, trial), already paid. */
  done: Array<{ task: MainTask; xp: number; levelUp: LevelUpResult }>;
  /** Scene tasks whose 收尾 just opened. */
  ready: MainTask[];
  /** Chapters finished now (one iron chest each). */
  chapters: number[];
  /** Achievement ids earned now (ml1–ml3, mlA1). */
  achievements: string[];
  /** 支线 finished now, paid. */
  side: Array<{ scene: string; gold: number }>;
}

function pay(s: GameState, _t: MainTask): { xp: number; levelUp: LevelUpResult } {
  const xp = Math.max(1, Math.round(xpToNext(s.level) * MAIN.xpShare));
  return { xp, levelUp: addXp(s, xp) };
}

function closeOut(s: GameState, out: MainTick, silent: boolean): void {
  const m = save(s);
  for (const c of MAIN_CHAPTERS) {
    if ((m.ch ?? []).includes(c.ch)) continue;
    if (!chapterTasks(c.ch).every((t) => m.done[t.id])) continue;
    (m.ch ??= []).push(c.ch);
    if (!silent) out.chapters.push(c.ch);
  }
  for (const r of [1, 2, 3] as const) {
    const id = `ml${r}`;
    if (MAIN_CHAPTERS.filter((c) => c.region === r).every((c) => (m.ch ?? []).includes(c.ch))) out.achievements.push(id);
  }
  if (MAIN_TASKS.every((t) => m.done[t.id])) out.achievements.push('mlA1');
}

/** Look at the save: finish what finished, open 收尾, pay chapters and 支线. Call after anything that may move it. */
export function mainTick(s: GameState): MainTick {
  const out: MainTick = { done: [], ready: [], chapters: [], achievements: [], side: [] };
  const m = save(s);
  const t0 = Date.now();
  if (!m.init) {
    // 老存档和入学测试: everything already met is ticked at once, no 收尾, no rewards, one summary.
    let n = 0;
    for (const t of MAIN_TASKS)
      if (!m.done[t.id] && taskProgress(s, t).ready) {
        m.done[t.id] = t0;
        n++;
      }
    for (const sc of sideScenes()) if (sceneState(sceneProgress(s, sc)) === 'done') (m.side ??= {})[sc.id] = t0;
    m.init = t0;
    closeOut(s, out, true);
    out.achievements = [];
    if (n) out.backfill = n;
    return out;
  }
  for (const t of MAIN_TASKS) {
    if (m.done[t.id]) continue;
    const pr = taskProgress(s, t);
    if (!pr.ready) continue;
    if (t.kind === 'scene') {
      if (!(m.told ??= {})[t.id]) {
        m.told[t.id] = t0;
        out.ready.push(t);
      }
      continue;
    }
    m.done[t.id] = t0;
    out.done.push({ task: t, ...pay(s, t) });
  }
  const cur = currentTask(s);
  if (cur && !(m.start ??= {})[cur.id]) m.start[cur.id] = t0;
  for (const sc of sideScenes()) {
    if (m.side?.[sc.id] || sceneState(sceneProgress(s, sc)) !== 'done') continue;
    (m.side ??= {})[sc.id] = t0;
    const gold = MAIN.sideKills * CONFIG.gold.perKill(s.level);
    s.gold += gold;
    addGearKill(s, sc.region, 1, MAIN.sideShards);
    out.side.push({ scene: sc.id, gold });
  }
  closeOut(s, out, false);
  return out;
}

/** 支线: every field scene of the A1 regions (its words all met). */
function sideScenes() {
  return SCENES.filter((sc) => sc.type === 'field' && sc.region <= 3 && (sc.words?.length ?? 0) > 0);
}

/** A 收尾 or 直接验收 passed: the task is done and paid. */
export function finishTask(s: GameState, t: MainTask): { xp: number; levelUp: LevelUpResult } {
  const m = save(s);
  if (m.done[t.id]) return { xp: 0, levelUp: addXp(s, 0) };
  m.done[t.id] = Date.now();
  return pay(s, t);
}

/** Minutes the task took (from becoming current to finished), or null. */
export function taskMinutes(s: GameState, t: MainTask): number | null {
  const a = s.main?.start?.[t.id];
  const b = s.main?.done[t.id];
  return a && b && b > a ? Math.round((b - a) / 60000) : null;
}

export function regionTitle(r: 1 | 2 | 3): string {
  return MAIN_REGION_TITLE[r];
}

// ---- 收尾 / 直接验收 ----------------------------------------------------------------------------------

export type MainRunMode = 'finale' | 'talk' | 'check';

export interface MainItem {
  q?: Question;
  talk?: TalkLine;
  /** Which kind it is, so a miss is replaced by the same kind. */
  kind: 'listen' | 'chunk' | 'order' | 'gram' | 'talk';
  /** Asked from an earlier task (螺旋回收). */
  back?: boolean;
  /** The word it is about. */
  w?: string;
}

export interface MainRun {
  task: string;
  mode: MainRunMode;
  items: MainItem[];
  at: number;
  right: number;
  wrong: number;
  need: number;
  /** finale / talk: stop for now after this many; check: exactly this many. */
  max: number;
  last?: { ok: boolean; input: string; answer: string; notes: string[] };
  over?: 'pass' | 'fail';
}

function exampleLines(w: Word): Array<{ de: string; zh: string }> {
  return (EXAMPLES[w.id] ?? [])
    .map(parse)
    .filter((p): p is NonNullable<typeof p> => !!p && !!p.zh)
    .map((p) => ({ de: `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim(), zh: p.zh }));
}

/** 听：hear a sentence of the word, pick what it means (its Chinese among two others of the same task). */
function listenQ(w: Word, pool: Word[], rng: Rng): Question | null {
  const ex = exampleLines(w);
  if (!ex.length) return null;
  const e = pick(rng, ex);
  const others = shuffle(rng, pool.filter((x) => x.id !== w.id).flatMap((x) => exampleLines(x).map((y) => y.zh)).filter((z) => z !== e.zh));
  const opts = [...new Set([e.zh, ...others])].slice(0, 3);
  if (opts.length < 2) return null;
  return { type: 'pickZh', prompt: '听：听这一句，选出它的意思（可以再听）', focus: '🔊 …', listen: e.de, full: e.de, options: shuffle(rng, opts), answer: e.zh };
}

/** 语块：the word's sentence (or its 句型) with the chunk blanked. */
function chunkQ(s: GameState, w: Word, rng: Rng): Question | null {
  // A 语块 is always the word in a sentence, also when its next review would be typed from the Chinese.
  const q = reviewQuestion(s, w.id, rng, { sentence: true });
  if (!q) return null;
  return { ...q, prompt: q.prompt.replace(/^[^：·]*(·[^：]*)?：/, '语块：') };
}

/** 说整句：put a sentence of the word together and type it. */
function orderQ(w: Word, rng: Rng): Question | null {
  const t = orderTask(w, rng);
  if (!t) return null;
  return { type: 'cloze', write: 'order', prompt: `说整句：用「${t.first}」开头，把词块排成一句，打出整句 · ${t.zh}`, focus: t.shown.join('  /  '), answer: t.answer, full: t.answer };
}

/** The German sentence a question is about (its answer when it has none). */
const lineOf = (q: Question): string => flat(q.full ?? q.answer);

/** A question of this kind that the run has not had: another word while there is one, and never the same sentence twice
 *  (1.0.122, 一场里的出题顺序; a generator picks one of the word's sentences at random, so it gets a few tries). */
function build(s: GameState, kind: MainItem['kind'], ws: Word[], pool: Word[], rng: Rng, had: MainItem[]): MainItem | null {
  const words = new Set(had.map((x) => x.w)), lines = new Set(had.map((x) => (x.q ? lineOf(x.q) : '')));
  const order = shuffle(rng, ws);
  for (const w of [...order.filter((x) => !words.has(x.id)), ...order.filter((x) => words.has(x.id))]) {
    for (let i = 0; i < 4; i++) {
      const q = kind === 'listen' ? listenQ(w, pool, rng) : kind === 'chunk' ? chunkQ(s, w, rng) : orderQ(w, rng);
      if (!q) break;
      if (!lines.has(lineOf(q))) return { q, kind, w: w.id };
    }
  }
  return null;
}

/** Words met in the tasks before this one (for the 螺旋回收 question): due reviews first. */
function backWords(s: GameState, t: MainTask): Word[] {
  const i = MAIN_TASKS.indexOf(t);
  const prev = MAIN_TASKS.slice(0, i).filter((x) => x.kind === 'scene').flatMap(mustWords).filter((id) => wordMet(s, id));
  if (!prev.length) return [];
  const due = new Set(contextDueWords(s));
  const d = prev.filter((id) => due.has(id));
  return (d.length ? d : prev.slice(-60)).map((id) => WORD_BY_ID[id]).filter(Boolean);
}

function taskWords(t: MainTask, s: GameState, onlyMet: boolean): Word[] {
  const ids = mustWords(t);
  const met = ids.filter((id) => wordMet(s, id));
  return (onlyMet && met.length >= 3 ? met : ids).map((id) => WORD_BY_ID[id]).filter((w) => w && !receptiveOnly(w));
}

/** Grammar questions for a grammar task, on words you have met. */
function gramItems(s: GameState, t: MainTask, n: number, rng: Rng): MainItem[] {
  const out: MainItem[] = [];
  const seen = new Set<string>();
  const ids = shuffle(rng, Object.keys(s.words));
  for (const id of ids) {
    if (out.length >= n) break;
    const w = WORD_BY_ID[id];
    if (!w) continue;
    for (const key of shuffle(rng, t.gram ?? [])) {
      const task = key === 'prepDat' || key === 'prepAcc' ? prepBlankTask(s, w, rng) : gramTaskOf(s, key as GramSys, w, rng);
      const line = task && flat(task.full ?? task.focus);
      if (!task || !line || seen.has(line)) continue;
      if ((key === 'prepDat' || key === 'prepAcc') && task.sys !== 'prepDat' && task.sys !== 'prepAcc') continue;
      seen.add(line);
      out.push({ q: gramQuestion(task), kind: 'gram', w: id });
      break;
    }
  }
  return out;
}

/** Can this task be checked at once (直接验收)? Scene tasks always; grammar tasks with a question generator. */
export function canCheck(t: MainTask): boolean {
  if (t.kind === 'scene') return true;
  if (t.kind !== 'gram') return false;
  return (t.gram ?? []).every((k) => !k.includes(':') && k !== 'conj' && k !== 'link');
}

/** 收尾 of a ready scene task: three questions (one from an earlier task), or the chapter's talk. */
export function startFinale(s: GameState, t: MainTask, rng: Rng): MainRun | null {
  if (t.talk) return { task: t.id, mode: 'talk', items: t.talk.lines.map((talk) => ({ talk, kind: 'talk' as const })), at: 0, right: 0, wrong: 0, need: MAIN.finaleNeed, max: MAIN.finaleMax };
  const own = taskWords(t, s, true);
  const pool = taskWords(t, s, false);
  const back = backWords(s, t);
  const kinds: MainItem['kind'][] = ['listen', 'chunk', 'order'];
  const backAt = back.length ? Math.floor(rng() * 3) : -1;
  const items: MainItem[] = [];
  kinds.forEach((k, i) => {
    const x = i === backAt ? build(s, k, back, back, rng, items) : build(s, k, own, pool, rng, items);
    const y = x ?? build(s, k === 'order' ? 'chunk' : k, own, pool, rng, items);
    if (y) items.push({ ...y, kind: k, back: i === backAt && !!x });
  });
  if (!items.length) return null;
  return { task: t.id, mode: 'finale', items, at: 0, right: 0, wrong: 0, need: Math.min(MAIN.finaleNeed, items.length), max: MAIN.finaleMax };
}

/** 直接验收: 6 questions, 5 right. Scene tasks: hear / chunk / sentence on its 必会词; grammar: its questions. */
export function startCheck(s: GameState, t: MainTask, rng: Rng): MainRun | null {
  if (!canCheck(t)) return null;
  let items: MainItem[] = [];
  if (t.kind === 'gram') items = gramItems(s, t, MAIN.checkN, rng);
  else {
    const ws = taskWords(t, s, false);
    const kinds: MainItem['kind'][] = ['listen', 'chunk', 'order', 'listen', 'chunk', 'order'];
    for (const k of kinds) {
      const x = build(s, k, ws, ws, rng, items);
      if (x) items.push(x);
    }
  }
  if (items.length < MAIN.checkN) return null;
  return { task: t.id, mode: 'check', items: items.slice(0, MAIN.checkN), at: 0, right: 0, wrong: 0, need: MAIN.checkNeed, max: MAIN.checkN };
}

export function currentItem(run: MainRun): MainItem | null {
  return run.over ? null : (run.items[run.at] ?? null);
}

/** Grade one answer, move on, and settle the run (pass / fail). A miss in a 收尾 brings a new question of the same kind. */
export function answerMain(s: GameState, run: MainRun, input: string, rng: Rng): void {
  const it = currentItem(run);
  if (!it) return;
  const t = MAIN_BY_ID[run.task];
  let ok: boolean;
  let answer: string;
  let notes: string[] = [];
  if (it.talk) {
    const v = normalize(input);
    ok = !!v && it.talk.ok.some((re) => re.test(v));
    answer = it.talk.model;
  } else {
    const r = gradeQuestion(s, null as unknown as Battle, it.q!, input);
    ok = r.ok;
    answer = it.q!.answer ?? r.correct ?? '';
    notes = r.notes ?? [];
  }
  run.last = { ok, input, answer, notes };
  if (ok) run.right++;
  else run.wrong++;
  run.at++;
  if (run.mode === 'check') {
    if (run.wrong > run.max - run.need) run.over = 'fail';
    else if (run.at >= run.items.length) run.over = run.right >= run.need ? 'pass' : 'fail';
    return;
  }
  if (run.right >= run.need) {
    run.over = 'pass';
    return;
  }
  if (run.at >= run.max) {
    run.over = 'fail';
    return;
  }
  if (!ok) {
    // 答错不算失败: another one of the same kind (a talk line comes back after the others).
    if (it.talk) run.items.push(it);
    else {
      const x = build(s, it.kind === 'gram' ? 'chunk' : it.kind, taskWords(t, s, true), taskWords(t, s, false), rng, run.items);
      if (x) run.items.push({ ...x, kind: it.kind });
    }
  }
  if (run.at >= run.items.length) run.over = run.right >= run.need ? 'pass' : 'fail';
}

/** 「你现在能用德语……了」: the task's title without its scene name. */
export function canDoLine(t: MainTask): string {
  const what = t.zh.includes('：') ? t.zh.split('：').slice(1).join('：') : t.zh;
  return what.replace(/^能/, '');
}

/** One sentence the player has written right in this task, to read out on finishing (or null). */
export function doneSentence(s: GameState, t: MainTask): string | null {
  for (const id of mustWords(t)) {
    if (!wordMet(s, id)) continue;
    const ex = exampleLines(WORD_BY_ID[id]);
    if (ex.length) return ex[0].de;
  }
  return null;
}

