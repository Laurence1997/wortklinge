// 主城全量筛选 (0.6.x, replaces 默写对决; 游戏设计「主城全量筛选」). At the examiner, from Lv2: pick region 1 / 2 /
// 3 / all, never-met and not-yet-open words included. One word at a time, Chinese and its part-of-speech tag only
// (numbers as digits), no letters, no sound. Nouns with the article; must be exactly right (no 笔误); words with the
// same Chinese all count and the one written retires. Right → retired (斩杀). Wrong or skipped → nothing changes.
// No damage, no timer, progress saved (a cursor per scope).
// XP is stored, not paid: each retired word goes into its home scene's 待领 and is paid the first time you walk
// into that scene (one normal kill each at the scene's level, level gap applied, at most one level's worth).

import { isPattern } from './satzmuster';
import { CONFIG, levelGapMult, xpToNext } from './config';
import { gradeTyped, type Verdict } from './grading';
import { isRetired, retire, stageOf } from './srs';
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

/** Words of a region still to learn (not 归名), for the summary line. */
export function regionLeft(s: GameState, region: number): { left: number; total: number; learned: number } {
  const ws = WORDS.filter((w) => (w.region ?? 1) === region && !w.tutorial && w.family !== 'truhe');
  const n = ws.filter((w) => learned(s, w)).length;
  return { left: ws.length - n, total: ws.length, learned: n };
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
  last?: { ok: boolean; skipped: boolean; word: Word; wrote?: Word; verdict?: Verdict; input: string; scene?: SceneDef; placed?: boolean; pend?: boolean };
  over: boolean;
}

/** 语气词 (Modalpartikeln) asked first (Lucas 2026-12-04「先刷掉语气词」): short, everywhere in spoken German. */
export const SCREEN_PARTICLES = ['ja', 'doch', 'mal', 'denn', 'auch', 'nur', 'schon', 'eben', 'halt', 'wohl', 'eigentlich', 'einfach', 'etwa', 'bloss', 'ruhig', 'vielleicht', 'ueberhaupt', 'aber', 'gar'];
const PARTICLE_SET = new Set(SCREEN_PARTICLES);
const GOETHE_TIER: Record<string, number> = { A1: 0, A2: 1, B1: 2 };

/** 1.0.46 (游戏设计 七「主城全量筛选」): 语气词 first, then easy to hard: Goethe A1 → A2 → B1 → none, inside each by
 *  frequency rank (unranked last). Word id → position. */
let ORDER: Map<string, number> | null = null;
export function screenOrder(): Map<string, number> {
  if (ORDER) return ORDER;
  const key = (w: Word): [number, number, number] => [PARTICLE_SET.has(w.id) ? 0 : 1, PARTICLE_SET.has(w.id) ? 0 : GOETHE_TIER[w.goethe ?? ''] ?? 3, w.rank ?? 1e6];
  const sorted = WORDS.map((w, i) => ({ w, i, k: key(w) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.i - b.i);
  ORDER = new Map(sorted.map((x, i) => [x.w.id, i]));
  return ORDER;
}

function nextWord(s: GameState, run: ScreenRun): Word | null {
  const ord = screenOrder();
  const pool = screenPool(s, run.scope)
    .filter((w) => !run.asked.has(w.id))
    .sort((a, b) => ord.get(a.id)! - ord.get(b.id)!);
  if (!pool.length) return null;
  const cur = screenSave(s).cursor[run.scope];
  const at = cur ? ord.get(cur) ?? -1 : -1;
  return pool.find((w) => ord.get(w.id)! > at) ?? pool[0];
}

export function startScreen(s: GameState, scope: ScreenScope): ScreenRun {
  const run: ScreenRun = { scope, current: null, cut: [], skipped: 0, wrong: 0, asked: new Set(), over: false };
  run.current = nextWord(s, run);
  run.over = !run.current;
  return run;
}

/** Retire a word found in town (never met → it joins the wordbook as named and retired). */
export function screenRetire(s: GameState, w: Word, t = now(s)): SceneDef | undefined {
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
    retire(s, w, t, true);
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

/** Answer the current word (`skip` = 「不会，下一个」). */
export function answerScreen(s: GameState, run: ScreenRun, input: string, skip = false): void {
  const w = run.current;
  if (!w || run.over) return;
  run.asked.add(w.id);
  screenSave(s).cursor[run.scope] = w.id;
  const shown = (screenSave(s).shown ??= {});
  if (skip) {
    run.skipped += 1;
    shown[w.id] = now(s);
    run.last = { ok: false, skipped: true, word: w, input: '' };
  } else {
    // Words with the same Chinese (brackets aside, same part-of-speech tag) all count; the one written retires.
    const cands = [w, ...WORDS.filter((x) => x.id !== w.id && sameMeaning(x, w) && !x.tutorial && x.family !== 'truhe' && !isPattern(x))];
    let hit: Word | null = null;
    let verdict = gradeTyped(input, w, hasArticleQuestion(w));
    for (const c of cands) {
      const v = gradeTyped(input, c, hasArticleQuestion(c));
      if (v.ok) {
        hit = c;
        verdict = v;
        break;
      }
    }
    if (hit && shown[hit.id] && !isRetired(s.words[hit.id])) {
      // The screen showed this answer before: written right now it is only 待验证 (checked in the field tomorrow).
      const t0 = now(s);
      const p = (s.words[hit.id] ??= { stage: 2, due: t0, firstSeen: t0, lastSeen: t0, relapse: 0, correct: 0, wrong: 0, read: 0, write: 0 });
      p.correct += 1;
      p.write = (p.write ?? 0) + 1;
      p.lastSeen = t0;
      p.pend = t0;
      run.last = { ok: true, skipped: false, word: w, wrote: hit, verdict, input: input.trim(), pend: true };
    } else if (hit) {
      const placed = !!s.words[hit.id]?.placed && !isRetired(s.words[hit.id]);
      const scene = isRetired(s.words[hit.id]) ? undefined : screenRetire(s, hit);
      run.cut.push(hit);
      run.last = { ok: true, skipped: false, word: w, wrote: hit, verdict, input: input.trim(), scene, placed };
    } else {
      run.wrong += 1;
      shown[w.id] = now(s);
      run.last = { ok: false, skipped: false, word: w, verdict, input: input.trim() };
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
