// 篝火「抽查和复习」(1.0.13, Lucas 2026-11-28: 打怪时插题太影响体验). Nothing is slipped into fights any more: due
// 语境复习 words and 推定会 spot checks wait at the bonfire, where the 守火人 shows a 「!」 with how many. The player
// chooses when: a round of CAMP.round questions (due reviews first, then spot checks), no damage, no timer, leave
// any time; every answer counts as soon as it is given. Not doing them costs nothing: a due word left 2 gaps
// overdue comes back as a review monster (as before), a 推定会 word simply stays 推定会.
// 语法补考 (1.0.122, Lucas 2026-12-25「单词怪只考自己句子里的语法」): a word monster asks only the grammar in its own sentences,
// so what few sentences show (mir / dir, trennbare Verben …) hardly comes in a fight. Up to CAMP.grams of those end a
// round, the never asked, weak and longest unseen first, in sentences of words you have met. The last of them is a 改写题
// when one of its kinds has not come for that long (a 改写怪 only asks for its own word's sentences too).

import { answerReview, bookEntryOfQuestion, genderSlip, gradeQuestion, gramQuestion, reviewQuestion, setArtKnown, typedArticle, type Battle, type Question, type TurnReport } from './combat';
import type { Slip } from './formSlip';
import { flat } from './askOrder';
import { xpToNext } from './config';
import { noteBook } from './gram/bookStat';
import { GRAM_LV, GRAM_SYSTEMS, gramOpen, gramTaskOf } from './gram/hook';
import { ownRewrites } from './gram/ownRewrite';
import { gramWeight, noteGram } from './gram/pickGram';
import { noteRewrite, openRwKinds, rwKindOf, rwTask, type RwKind } from './gram/rewrite';
import type { GramSys, GramTask } from './gram/task';
import { noteRestMiss } from './restSummary';
import { placedPick, isPlaced } from './placement';
import { pick, shuffle, type Rng } from './rng';
import { contextDueWords } from './srs';
import { gearOnCamp } from './gearfx';
import { addGearKill, addXp, dayKey, gearRegion, now, todayLog, type GameState } from './state';
import type { Word } from './types';
import { WORD_BY_ID } from '../data/words';

export const CAMP = {
  /** Questions per round: about 3 minutes at ~15–20 s a typed sentence; 「再来一组」 for more. */
  round: 10,
  /** Grammar questions after them, and how many a day the 「!」 counts. */
  grams: 3,
  gramsDay: 9,
  /** A grammar is long unseen after this many other grammar questions; a new one is left to the fights for two levels. */
  gramAfter: 40,
  gramLevels: 2,
  /** XP per right answer, as a share of the current level (the hit it used to deal in a fight). */
  xpShare: 0.01,
  /** The 「!」 count shows at most this (「99+」 above). */
  badgeMax: 99,
};

export interface CampRun {
  ids: string[];
  /** 语法补考: they follow the words. */
  grams: Question[];
  at: number;
  q: Question | null;
  right: number;
  wrong: number;
  /** 勉强通过 (三档判分, 手机复习页教学评估 1): the right word with its form off. */
  shaky: number;
  xp: number;
  /** From the 词条 of your weapons (1.0.125). */
  gold: number;
  shards: number;
  confirmed: number;
  /** `review`: what it did to the word; missing for a grammar question. */
  last?: { ok: boolean; slip?: Slip; input: string; answer: string; full?: string; notes: string[]; review?: NonNullable<TurnReport['review']>; levels: number[] };
}

/** How many questions a round has. */
export const campTotal = (run: CampRun): number => run.ids.length + run.grams.length;

/** How many are waiting: due 语境复习 words, 推定会 words, and the grammar of the next round. */
export function campPending(s: GameState): { due: number; placed: number; gram: number } {
  const due = contextDueWords(s).filter((id) => WORD_BY_ID[id]).length;
  const placed = Object.values(s.words).filter(isPlaced).length;
  return { due, placed, gram: gramsWaiting(s) };
}

/** The badge over the 守火人: due reviews always count; 推定会 words only while there are some (never more than a round). */
export function campBadge(s: GameState): number {
  const p = campPending(s);
  return p.due + Math.min(p.placed, CAMP.round) + p.gram;
}

/** Grammar asked at the bonfire today. */
function gramsToday(s: GameState): number {
  const c = s.gram?.camp;
  return c && c[0] === dayKey(now(s)) ? c[1] : 0;
}

/** Open grammar that has not come for a long while, or never: what the player needs most first. */
function staleGrams(s: GameState): GramSys[] {
  const last = (g: GramSys) => s.gram?.stat?.[g]?.[2] ?? 0;
  return GRAM_SYSTEMS.filter((g) => gramOpen(s, g) && s.level >= GRAM_LV[g]! + CAMP.gramLevels && (s.gram?.seq ?? 0) - last(g) >= CAMP.gramAfter)
    .sort((a, b) => gramWeight(s, b) - gramWeight(s, a) || last(a) - last(b));
}

/** 改写题: the kind that has not come for as long, the longest first. */
function staleRewrite(s: GameState): RwKind | undefined {
  const last = (k: RwKind) => s.gram?.rw?.[k] ?? 0;
  return openRwKinds(s.level - CAMP.gramLevels)
    .filter((k) => (s.gram?.seq ?? 0) - last(k) >= CAMP.gramAfter)
    .sort((a, b) => last(a) - last(b))[0];
}

/** How many words are asked for a sentence of their own before a hand-written one is taken (被动, 关系从句 and 名词式 are on few). */
const RW_TRIES = 40;
function campRewrite(k: RwKind, known: Word[], rng: Rng, had: Question[]): Question {
  for (const word of shuffle(rng, [...known]).slice(0, RW_TRIES)) {
    const ts = (k !== 'nominal' && ownRewrites(word).get(k)?.filter((t) => !had.some((q) => flat(q.gram!.full) === flat(t.full)))) || [];
    if (ts.length) {
      const t = pick(rng, ts);
      return { ...gramQuestion({ ...t, prompt: t.prompt.replace('改写怪：', '改写：') }), word };
    }
  }
  return gramQuestion(rwTask(k, rng, false));
}

/** Its rule is shown once, the first time it comes. */
export const newGram = (s: GameState, t: GramTask): boolean => (t.sys === 'rewrite' ? s.gram?.rw?.[rwKindOf(t)] === undefined : !s.gram?.stat?.[t.sys]);

/** Per save: how many words were known when a grammar was last looked for, and whether one of them had a sentence for it. A
 *  miss is looked for again once a tenth more of them are known. */
const LOOKED = new WeakMap<GameState, Map<GramSys, { known: number; hit: boolean }>>();

/** One question of this grammar on a word you have met, or null. */
function campGram(s: GameState, g: GramSys, known: Word[], rng: Rng, had: GramTask[]): { task: GramTask; word: Word } | null {
  const seen = LOOKED.get(s) ?? new Map<GramSys, { known: number; hit: boolean }>();
  LOOKED.set(s, seen);
  const last = seen.get(g);
  if (last && !last.hit && known.length < last.known * 1.1) return null;
  for (const word of shuffle(rng, [...known])) {
    const task = gramTaskOf(s, g, word, rng);
    if (!task || task.passage || had.some((x) => flat(x.full) === flat(task.full))) continue;
    seen.set(g, { known: known.length, hit: true });
    return { task, word };
  }
  if (!had.length) seen.set(g, { known: known.length, hit: false });
  return null;
}

const wordsMet = (s: GameState): Word[] => Object.keys(s.words).map((id) => WORD_BY_ID[id]).filter((w): w is Word => !!w && w.pos !== 'phr');

/** How many grammar questions the next round would bring. */
function gramsWaiting(s: GameState): number {
  if (gramsToday(s) >= CAMP.gramsDay) return 0;
  let known: Word[] | undefined;
  let n = staleRewrite(s) ? 1 : 0;
  for (const g of staleGrams(s)) {
    if (LOOKED.get(s)?.get(g)?.hit || campGram(s, g, (known ??= wordsMet(s)), Math.random, [])) n++;
    if (n >= CAMP.grams) break;
  }
  return n;
}

/** A round: due words first (most overdue first), the rest spot checks spread over the bands, then the grammar. */
export function startCamp(s: GameState, rng: Rng): CampRun | null {
  const ids = contextDueWords(s).filter((id) => WORD_BY_ID[id]).slice(0, CAMP.round);
  const taken = new Set(ids);
  while (ids.length < CAMP.round) {
    const id = placedPick(s, rng, taken);
    if (!id) break;
    ids.push(id);
    taken.add(id);
  }
  const grams: Question[] = [];
  const known = wordsMet(s).filter((w) => !taken.has(w.id));
  const rewrite = staleRewrite(s);
  for (const g of staleGrams(s)) {
    if (grams.length >= CAMP.grams - (rewrite ? 1 : 0)) break;
    const x = campGram(s, g, known, rng, grams.map((q) => q.gram!));
    if (x) grams.push({ ...gramQuestion(x.task), word: x.word });
  }
  if (rewrite) grams.push(campRewrite(rewrite, known, rng, grams));
  if (!ids.length && !grams.length) return null;
  const run: CampRun = { ids, grams, at: 0, q: null, right: 0, wrong: 0, shaky: 0, xp: 0, gold: 0, shards: 0, confirmed: 0 };
  nextQ(s, run, rng);
  return run;
}

function nextQ(s: GameState, run: CampRun, rng: Rng): void {
  run.q = null;
  while (run.at < run.ids.length && !run.q) {
    run.q = reviewQuestion(s, run.ids[run.at], rng);
    if (!run.q) run.at++;
  }
  run.q ??= run.grams[run.at - run.ids.length] ?? null;
}

/** Grade one answer and move on. A word confirmed for a whole band (placedConfirm) may empty later questions of
 *  the round; those are skipped. */
export function answerCamp(s: GameState, run: CampRun, input: string, rng: Rng): void {
  const q = run.q;
  if (!q) return;
  // Neither a review nor a grammar question looks at the fight's monster (typed / cloze grade the reviewed word itself).
  const v = gradeQuestion(s, null as unknown as Battle, q, input);
  // 三档判分 (手机复习页教学评估 1, Lucas 2026-12-10 按推荐): the right word with its form off is 勉强通过 — reviewed
  // sooner, no relapse, counted right with its XP; a spot check counts as confirmed.
  const slip = v.ok ? undefined : v.slip;
  const ok = v.ok || !!slip;
  const review = q.gram ? undefined : answerReview(s, q, ok, slip ? 'shaky' : 'clean', slip?.book);
  if (q.gram) {
    if (q.gram.sys === 'rewrite') noteRewrite(s, q.gram);
    else noteGram(s, q.gram.sys, ok);
    noteBook(s, bookEntryOfQuestion(q, q.word), ok);
    s.gram!.camp = [dayKey(now(s)), gramsToday(s) + 1];
  }
  // 1.0.48 (Lucas 2026-12-04): reviews at the 守火人 count in today's 答对 / 答错 (学习记录, 今日答对) like any answer.
  if (review || q.gram) {
    const log = todayLog(s);
    if (ok) log.correct += 1;
    else log.wrong += 1;
  }
  // 认过的词自动选相 (1.0.26): the reviewed noun's article written right proves its gender; a wrong gender takes it back.
  const rw = q.review ? WORD_BY_ID[q.review] : undefined;
  if (rw?.art) {
    const art = typedArticle(input, rw);
    if (art && genderSlip(rw, art)) setArtKnown(s, rw, false);
    else if (ok && art) setArtKnown(s, rw, true);
  }
  let levels: number[] = [];
  if (ok) {
    if (slip) run.shaky++;
    else run.right++;
    const line = gearOnCamp(s); // 武器的词条 「篝火抽查」 (gearfx.ts)
    const xp = Math.max(1, Math.round(xpToNext(s.level) * CAMP.xpShare * line.xp));
    run.xp += xp;
    run.gold += line.gold;
    run.shards += line.shards;
    s.gold += line.gold;
    if (line.shards) addGearKill(s, gearRegion(s), 1, line.shards);
    levels = addXp(s, xp).levels;
  } else {
    run.wrong++;
    if (q.review) noteRestMiss(s, q.review); // 篝火小结 (1.0.26)
  }
  run.confirmed += review?.confirmed ?? 0;
  if (review || q.gram) run.last = { ok, slip, input, answer: q.answer ?? '', full: q.full ?? q.gram?.full, notes: v.notes, review: review ?? undefined, levels };
  run.at++;
  // Skip words that stopped being due / 推定会 meanwhile (a band confirmed as a whole).
  while (run.at < run.ids.length) {
    const p = s.words[run.ids[run.at]];
    if (isPlaced(p) || contextDueWords(s).includes(run.ids[run.at])) break;
    run.at++;
  }
  nextQ(s, run, rng);
}
