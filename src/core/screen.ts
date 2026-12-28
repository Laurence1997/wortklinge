// 主城全量筛选 (0.6.x, replaces 默写对决; 游戏设计「主城全量筛选」). At the examiner, from Lv2: pick region 1 / 2 /
// 3 / all, never-met and not-yet-open words included. One word at a time, Chinese and its part-of-speech tag only
// (numbers as digits), no letters, no sound. Nouns with the article; must be exactly right to retire; a 笔误 (one
// letter off, same rule as in battle, 1.0.104) only makes it 待验证; words with the
// same Chinese all count: the one written retires, the one asked is asked once more (1.0.126). Right → retired (斩杀).
// Wrong or skipped → nothing changes.
// No damage, no timer, progress saved (a cursor per scope).
// XP is stored, not paid: each retired word goes into its home scene's 待领 and is paid the first time you walk
// into that scene (one normal kill each at the scene's level, level gap applied, at most one level's worth).

import { isPattern } from './satzmuster';
import { CONFIG, levelGapMult, xpToNext } from './config';
import { gradeTyped, normalize, type Verdict } from './grading';
import { EXAMPLES, parse } from './cloze';
import { synonymsOf } from './dedef';
import { noteKeep } from './keep';
import { typoOk } from './cut';
import { failVerify, isRetired, pendingToday, retire, stageOf } from './srs';
import { addXp, now, SCREEN_ORDER, type GameState, type LevelUpResult } from './state';
import type { Word } from './types';
import { hasArticleQuestion, posTag, WORDS } from '../data/words';
import { HOME_SCENE, SCENE_BY_ID, type SceneDef } from '../data/world';

/** A region number ('1', '9' …), everything, or only the 推定会 words (试玩 44). */
export type ScreenScope = `${number}` | 'all' | 'placed';
export const SCREEN = { fromLevel: 2 };

const HOME = HOME_SCENE; // own groups + 蚀变 groups (src/data/world.ts)
export function homeScene(wordId: string): SceneDef | undefined {
  return HOME[wordId];
}

export interface ScreenSave {
  /** 待领: scene id → word ids retired in town whose XP waits there. */
  pending: Record<string, string[]>;
  /** Last word answered per scope (the next one follows it in screenOrder). */
  cursor: Partial<Record<ScreenScope, string>>;
  /** Which order the cursors were saved in (1.0.46 = SCREEN_ORDER; absent = the old word-list order). */
  ord?: number;
  /** 审查修订 C2: words whose answer the screen showed (wrong or skipped): written right later → only 待验证. */
  shown?: Record<string, number>;
}

export function screenSave(s: GameState): ScreenSave {
  s.screen ??= { pending: {}, cursor: {}, ord: SCREEN_ORDER };
  s.screen.pending ??= {};
  s.screen.cursor ??= {};
  return s.screen;
}

const inScope = (s: GameState, w: Word, scope: ScreenScope) =>
  scope === 'all' || (scope === 'placed' ? !!s.words[w.id]?.placed && !s.words[w.id]?.retired : String(w.region ?? 1) === scope);

/** 2026-11-23 Lucas: a learned word is one the HUD counts as 归名 (retired, or 归名 and not due), so the summary
 *  line and the HUD agree and the examiner never asks a word you already know. A 归名 word that comes due counts
 *  as 半名 in both places and can be asked again. */
const learned = (s: GameState, w: Word) => stageOf(s, w) === 3 && !s.words[w.id]?.placed;

/** Words this scope can still ask: everything but learned, tutorial and chest words. */
export function screenPool(s: GameState, scope: ScreenScope): Word[] {
  // 句型怪 are learned in the field only (审核 1.0.9 H2): the examiner can't ask a pattern from its Chinese.
  return WORDS.filter((w) => inScope(s, w, scope) && !w.tutorial && w.family !== 'truhe' && !isPattern(w) && !learned(s, w) && !s.words[w.id]?.pend);
}

/** 1.0.105 分三批 (Lucas 2026-12-22「先把余下的词过完，再考写错的和等待斩杀的」): never asked here → written wrong or
 *  skipped here (their answer was shown) → 待验证 from an earlier day. Worked out fresh every time from the save
 *  (`shown`, `pend`), so switching scope or coming back days later never re-asks or recounts. */
export type ScreenBatch = 'fresh' | 'redo' | 'verify';
export const BATCH_ZH: Record<ScreenBatch, string> = { fresh: '没考过的', redo: '写错和跳过的', verify: '待验证的' };
const eligible = (s: GameState, w: Word, scope: ScreenScope) => inScope(s, w, scope) && !w.tutorial && w.family !== 'truhe' && !isPattern(w);
export function screenBatches(s: GameState, scope: ScreenScope, t = now(s)): Record<ScreenBatch, Word[]> & { today: number; cut: number } {
  const shown = screenSave(s).shown ?? {};
  const out = { fresh: [] as Word[], redo: [] as Word[], verify: [] as Word[], today: 0, cut: 0 };
  for (const w of WORDS) {
    if (!eligible(s, w, scope)) continue;
    const p = s.words[w.id];
    if (isRetired(p)) out.cut += 1;
    else if (p?.pend) {
      if (pendingToday(p, t)) out.today += 1;
      else out.verify.push(w);
    } else if (learned(s, w)) continue;
    else if (shown[w.id]) out.redo.push(w);
    else out.fresh.push(w);
  }
  return out;
}

/** Words of a region still to learn (not 归名), for the summary line. */
export function regionLeft(s: GameState, region: number): { left: number; total: number; learned: number } {
  const ws = WORDS.filter((w) => (w.region ?? 1) === region && !w.tutorial && w.family !== 'truhe');
  const n = ws.filter((w) => learned(s, w)).length;
  return { left: ws.length - n, total: ws.length, learned: n };
}

/** 1.0.126 (Lucas 2026-12-28 选 1): another word of the same Chinese was written (kennen for kennenlernen). It got its
 *  own credit; the word asked stays for one more answer. `shape` = its first letter and length: 近义 sentences often fit both. */
export interface SameHit {
  /** What the word written got: retired now, 待验证 (its answer was shown before), or it was 斩杀 already. */
  got: 'cut' | 'pend' | 'had';
  /** Where the XP of a word retired now waits. */
  scene?: SceneDef;
  shape: { first: string; letters: number };
}

export interface ScreenRun {
  scope: ScreenScope;
  current: Word | null;
  /** Retired this session. */
  cut: Word[];
  skipped: number;
  wrong: number;
  /** Asked this session (a round ends after one pass through the pool). */
  asked: Set<string>;
  /** 1.0.103 进度: words this scope could still ask when the round began (the bar counts toward it).
   *  1.0.105: the size of the current batch when it began (a new batch counts from 1 again). */
  total: number;
  /** 1.0.105: which batch is being asked, and how many of it were asked this session. */
  batch?: ScreenBatch;
  batchDone: number;
  /** 1.0.103 近义容错: the current word got a real word close in meaning once (no verdict yet; the next answer counts). */
  near?: { wrote: Word; hints: Array<{ line: string; zh: string }>; same?: SameHit };
  last?: { ok: boolean; skipped: boolean; word: Word; wrote?: Word; verdict?: Verdict; input: string; scene?: SceneDef; placed?: boolean; pend?: boolean; near?: Word; typo?: boolean; verified?: boolean; failed?: boolean };
  over: boolean;
}

/** 语气词 (Modalpartikeln) asked first (Lucas 2026-12-04「先刷掉语气词」): short, everywhere in spoken German.
 *  1.0.103 (Lucas 2026-12-16「按推荐」): only the six A1 ones open; eben / halt / wohl / überhaupt … (vague in Chinese,
 *  the hardest to write from it) go back to their own Goethe level. */
export const SCREEN_PARTICLES = ['ja', 'doch', 'mal', 'aber', 'auch', 'denn'];
const PARTICLE_SET = new Set(SCREEN_PARTICLES);
const GOETHE_TIER: Record<string, number> = { A1: 0, A2: 1, B1: 2 };
/** Function words (虚词): asked after the content words of the same level — sein / haben / werden and the modal verbs
 *  are verbs in the list but as hard to pin to one Chinese word as so / da / also. */
const FUNCTION_VERBS = new Set(['sein', 'haben', 'werden', 'koennen', 'muessen', 'sollen', 'wollen', 'duerfen', 'moegen', 'lassen', 'tun']);
export const isFunctionWord = (w: Word): boolean => w.pos === 'phr' || w.pos === 'q' || FUNCTION_VERBS.has(w.id);

/** 1.0.46 → 1.0.103 (游戏设计 七「主城全量筛选」, Lucas 2026-12-16「循序渐进」): the six A1 语气词 first, then easy to
 *  hard: Goethe A1 → A2 → B1 → none; inside each by the word's game level (the order you would meet it), content words
 *  before function words of the same level, then frequency rank (unranked last). Word id → position. */
let ORDER: Map<string, number> | null = null;
export function screenOrder(): Map<string, number> {
  if (ORDER) return ORDER;
  const key = (w: Word): number[] => {
    const p = PARTICLE_SET.has(w.id);
    return [p ? 0 : 1, p ? 0 : GOETHE_TIER[w.goethe ?? ''] ?? 3, p ? 0 : w.lvl, p ? 0 : isFunctionWord(w) ? 1 : 0, w.rank ?? 1e6];
  };
  const sorted = WORDS.map((w, i) => ({ w, i, k: key(w) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.k[3] - b.k[3] || a.k[4] - b.k[4] || a.i - b.i);
  ORDER = new Map(sorted.map((x, i) => [x.w.id, i]));
  return ORDER;
}

function nextWord(s: GameState, run: ScreenRun): Word | null {
  const ord = screenOrder();
  const b = screenBatches(s, run.scope);
  for (const k of ['fresh', 'redo', 'verify'] as const) {
    const left = b[k].filter((w) => !run.asked.has(w.id)).sort((x, y) => ord.get(x.id)! - ord.get(y.id)!);
    if (!left.length) continue;
    if (run.batch !== k) {
      run.batch = k;
      run.total = left.length;
      run.batchDone = 0;
    }
    return left[0];
  }
  return null;
}

export function startScreen(s: GameState, scope: ScreenScope): ScreenRun {
  const run: ScreenRun = { scope, current: null, cut: [], skipped: 0, wrong: 0, asked: new Set(), over: false, total: 0, batchDone: 0 };
  run.current = nextWord(s, run);
  run.over = !run.current;
  return run;
}

/** Retire a word found in town (never met → it joins the wordbook as named and retired). */
export function screenRetire(s: GameState, w: Word, t = now(s), known = true): SceneDef | undefined {
  const p = s.words[w.id];
  // 入学测试: a 推定会 word already paid its XP through the entry level; retire it without storing more.
  const wasPlaced = !!p?.placed && !p.retired;
  if (p) {
    delete p.placed;
    if (wasPlaced) delete p.ctxDone;
  }
  if (!p) s.words[w.id] = { stage: 3, due: t + CONFIG.srs.recheck, firstSeen: t, lastSeen: t, relapse: 0, correct: 1, wrong: 0, read: 0, write: 1, retired: t, sure: true }; // 会的词不再回响抽查 (Lucas 2026-11-27)
  else {
    p.correct += 1;
    p.write = (p.write ?? 0) + 1;
    retire(s, w, t, known);
  }
  const sc = homeScene(w.id);
  if (wasPlaced) return undefined;
  if (sc) {
    const pend = screenSave(s).pending;
    pend[sc.id] = [...new Set([...(pend[sc.id] ?? []), w.id])];
  }
  return sc;
}

const baseZh = (zh: string) => zh.replace(/（[^）]*）|\([^)]*\)/g, '').trim();
/** 「再见（熟人之间）」 and 「再见（正式）」 both answer 再见; a noun and a verb with the same Chinese don't. */
export function sameMeaning(a: Word, b: Word): boolean {
  return baseZh(a.zh) === baseZh(b.zh) && posTag(a) === posTag(b);
}

const shapeOf = (w: Word) => ({ first: [...w.de][0], letters: [...w.de].filter((c) => /\p{L}/u.test(c)).length });

/** Credit a word written right at the examiner: 待验证 when the screen showed its answer before, else retired. */
function creditWord(s: GameState, w: Word): { got: SameHit['got']; scene?: SceneDef; placed: boolean } {
  const p0 = s.words[w.id];
  if (isRetired(p0)) return { got: 'had', placed: false };
  if (screenSave(s).shown?.[w.id]) {
    // The screen showed this answer before: written right now it is only 待验证 (checked in the field tomorrow).
    const t0 = now(s);
    const p = (s.words[w.id] ??= { stage: 2, due: t0, firstSeen: t0, lastSeen: t0, relapse: 0, correct: 0, wrong: 0, read: 0, write: 0 });
    p.correct += 1;
    p.write = (p.write ?? 0) + 1;
    p.lastSeen = t0;
    p.pend = t0;
    return { got: 'pend', placed: false };
  }
  const placed = !!p0?.placed;
  return { got: 'cut', placed, scene: screenRetire(s, w) };
}

/** Answer the current word (`skip` = 「不会，下一个」). */
export function answerScreen(s: GameState, run: ScreenRun, input: string, skip = false): void {
  const w = run.current;
  if (!w || run.over) return;
  // 近义容错 (Lucas 2026-12-16「按推荐」, finden for 「找」 = suchen): a real word close in meaning is not wrong the
  // first time — the word stays, with its example sentences (blanked, with Chinese) as the hint. The next answer counts.
  if (!skip && !run.near && !gradeTyped(input, w, hasArticleQuestion(w)).ok && !WORDS.some((c) => c.id !== w.id && sameMeaning(c, w) && gradeTyped(input, c, hasArticleQuestion(c)).ok)) {
    const x = nearWord(input, w);
    if (x) {
      run.near = { wrote: x, hints: hintLines(w) };
      return;
    }
  }
  // 同中文 (1.0.126): the other word of the same Chinese gets its credit, and this one is asked again. The same word a
  // second time is wrong. Before, nothing was kept for the word asked, so it stayed 「没考过」 for ever.
  if (!skip && !gradeTyped(input, w, hasArticleQuestion(w)).ok) {
    const other = WORDS.find((x) => x.id !== w.id && sameMeaning(x, w) && !x.tutorial && x.family !== 'truhe' && !isPattern(x) && gradeTyped(input, x, hasArticleQuestion(x)).ok);
    if (other && !(run.near?.same && run.near.wrote.id === other.id)) {
      // It leaves the batch without being asked: count it, or the bar never fills.
      const counted = !!run.batch && !run.asked.has(other.id) && screenBatches(s, run.scope)[run.batch].includes(other);
      const c = creditWord(s, other);
      if (counted) {
        run.asked.add(other.id);
        run.batchDone += 1;
      }
      if (c.got === 'cut') run.cut.push(other);
      run.near = { wrote: other, hints: hintLines(w), same: { got: c.got, scene: c.scene, shape: shapeOf(w) } };
      return;
    }
  }
  const near = run.near?.wrote;
  const helped = !!run.near?.same;
  run.near = undefined;
  run.asked.add(w.id);
  run.batchDone += 1;
  screenSave(s).cursor[run.scope] = w.id;
  const shown = (screenSave(s).shown ??= {});
  // 1.0.105 第三批: 待验证 from an earlier day is checked here like in the field — right retires, wrong or skipped
  // goes back to the normal reviews (failVerify).
  const wp = s.words[w.id];
  const verify = !!wp?.pend && !pendingToday(wp, now(s)) && !isRetired(wp);
  if (skip) {
    noteKeep(s, wp, false);
    run.skipped += 1;
    shown[w.id] = now(s);
    if (verify) failVerify(s, w);
    run.last = { ok: false, skipped: true, word: w, input: '', failed: verify || undefined };
  } else {
    const verdict = gradeTyped(input, w, hasArticleQuestion(w));
    // 单词记得牢不牢 (1.0.124): a 归名 word that waited too long is asked cold here (not after the 同中文 hint).
    if (!helped) noteKeep(s, wp, verdict.ok || typoOk(input, w, hasArticleQuestion(w)));
    if (verdict.ok && verify) {
      const scene = screenRetire(s, w, now(s), false);
      run.cut.push(w);
      run.last = { ok: true, skipped: false, word: w, wrote: w, verdict, input: input.trim(), scene, verified: true, near };
    } else if (verdict.ok) {
      const c = creditWord(s, w);
      if (c.got !== 'pend') run.cut.push(w);
      run.last = { ok: true, skipped: false, word: w, wrote: w, verdict, input: input.trim(), ...(c.got === 'pend' ? { pend: true } : { scene: c.scene, placed: c.placed, near }) };
    } else if (typoOk(input, w, hasArticleQuestion(w)) && !isRetired(s.words[w.id])) {
      // 差一个字母 (1.0.104, Lucas 2026-12-18 选 A; die dochter for die Tochter): not 不会 — 待验证, like a word whose
      // answer was shown here: one right writing in the field tomorrow retires it. No XP stored, not asked again.
      const t0 = now(s);
      const p = (s.words[w.id] ??= { stage: 2, due: t0, firstSeen: t0, lastSeen: t0, relapse: 0, correct: 0, wrong: 0, read: 0, write: 0 });
      p.lastSeen = t0;
      p.pend = t0;
      shown[w.id] = t0;
      run.last = { ok: true, skipped: false, word: w, wrote: w, verdict, input: input.trim(), pend: true, typo: true, near };
    } else {
      run.wrong += 1;
      shown[w.id] = now(s);
      if (verify) failVerify(s, w);
      run.last = { ok: false, skipped: false, word: w, verdict, input: input.trim(), near, failed: verify || undefined };
    }
  }
  run.current = nextWord(s, run);
  if (!run.current) run.over = true;
}

/** 待领 XP of a scene right now: one normal new-monster kill per word at the word's level, level gap applied,
 *  at most one level's worth. */
export function pendingXp(s: GameState, sceneId: string): number {
  const ids = screenSave(s).pending[sceneId] ?? [];
  let xp = 0;
  for (const id of ids) {
    const w = WORDS.find((x) => x.id === id);
    if (!w) continue;
    const gap = levelGapMult(s.level, w.lvl);
    xp += gap === 0 ? 1 : CONFIG.xp.newMonster * gap;
  }
  return Math.min(Math.round(xp), xpToNext(s.level));
}

/** Walking into a scene pays its 待领 (and clears it). */
export function claimScene(s: GameState, sceneId: string): { words: number; xp: number; levelUp: LevelUpResult } | null {
  const pend = screenSave(s).pending;
  const ids = pend[sceneId];
  if (!ids?.length || !SCENE_BY_ID[sceneId]) return null;
  const xp = pendingXp(s, sceneId);
  delete pend[sceneId];
  return { words: ids.length, xp, levelUp: addXp(s, xp) };
}

/** Scenes with XP waiting (for the map's gold dots and the wordbook line). */
export function pendingScenes(s: GameState): SceneDef[] {
  return Object.entries(screenSave(s).pending)
    .filter(([, ids]) => ids.length)
    .map(([id]) => SCENE_BY_ID[id])
    .filter(Boolean);
}

/** 近义容错 (1.0.103): the input spells another real word that is a 近义词 of the target (synonymsOf: relations.tsv,
 *  易混词 pairs, a shared sense of the Chinese). That word, or null. */
export function nearWord(input: string, w: Word): Word | null {
  const n = normalize(input).replace(/^(der|die|das) /, '');
  if (!n || n === normalize(w.de)) return null;
  return synonymsOf(w).find((x) => normalize(x.de) === n) ?? null;
}

/** Up to three example sentences of the target with it blanked out, each with its Chinese, as the 近义容错 hint.
 *  One sentence alone may fit the near word too (Ich muss meinen Schlüssel ___ takes finden as well), so all of them. */
export function hintLines(w: Word): Array<{ line: string; zh: string }> {
  const out: Array<{ line: string; zh: string }> = [];
  for (const raw of EXAMPLES[w.id] ?? []) {
    const p = parse(raw);
    if (!p || !p.zh) continue;
    out.push({ line: `${p.before}___${p.after}`.replace(/\s+/g, ' ').trim(), zh: p.zh });
    if (out.length >= 3) break;
  }
  return out;
}

/** Where a one-letter slip is: the right form split around the letter that differs (`bad` = '' when a letter is
 *  extra, `extra` = that letter). Compared without case, so 「dochter」 marks the T of 「Tochter」. */
export function typoMark(typed: string, right: string): { pre: string; bad: string; post: string; extra?: string } {
  const a = typed.trim().toLowerCase();
  const b = right.toLowerCase();
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length > b.length) return { pre: right.slice(0, i), bad: '', post: right.slice(i), extra: typed.trim()[i] };
  return { pre: right.slice(0, i), bad: right.slice(i, i + 1), post: right.slice(i + 1) };
}
