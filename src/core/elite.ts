// 野外精英 · 场景精英 (游戏设计「野外精英：场景精英」, Lucas 2026-11-23).
// An elite is a three-part quiz on one field scene: it carries three of the scene's words and asks
// ① recognise (stance / meaning) → ② use (cloze; conjugation for verbs; typing when there is no example)
// → ③ write (typing; conjugation for verbs). Each part is one same-level monster's HP of that word.
// First elite: half of the scene's group at 半名 (归名 and retired count). Review elite: 3+ group words due.

import { CONFIG } from './config';
import { isRetired, needsVerify, pendingToday, reviewMon } from './srs';
import { dayKey, now, type GameState } from './state';
import type { Word } from './types';
import { has } from './unlocks';
import { eligible } from './spawn';
import type { SceneDef } from '../data/world';
import { WORD_BY_ID } from '../data/words';
import { pickChallenge } from './challenge';
import type { Rng } from './rng';
import { assignRule, type EliteRule } from './eliteRules';
import { quietOnes, sayEachOther } from './askOrder';

export interface ElitePick {
  scene: string;
  /** Word ids, in fighting order (one per part). */
  words: string[];
  /** A review elite (it came back because its words are due). */
  review: boolean;
  /** 挑战怪 (rev 342): the part (always the 3rd, «write») that carries a challenge-pool word instead. */
  challengeSeg?: number;
  /** 精英 2.0 (1.0.79): its rule (null = a plain elite). Picked with the words, so the label shows it. */
  rule?: EliteRule | null;
  /** 精英 2.0 按节奏: sent by the rhythm (12–15 field wins), not by the scene's own conditions. */
  rhythm?: boolean;
}

/** 场景精英 3rd part: 30% of the time a word from the scene's challenge pool (rev 342). */
export const ELITE_CHALLENGE = 0.3;

function withChallenge(s: GameState, sc: SceneDef, pick: ElitePick, taken: Set<string>, rng?: Rng): ElitePick {
  if (!rng || !sc.zone || rng() >= ELITE_CHALLENGE) return pick;
  const seg = CONFIG.elite.segs - 1;
  const c = pickChallenge(s, sc.zone, 1, new Set([...taken, ...pick.words]), rng).find((w) => eligible(s, w) && !pick.words.some((id) => sayEachOther(WORD_BY_ID[id], w)));
  if (!c) return pick;
  const words = [...pick.words];
  words[seg] = c.id;
  return { ...pick, words, challengeSeg: seg };
}

/** How many times this scene's elite has been beaten (a save flag, no format change). */
export function eliteWins(s: GameState, sceneId: string): number {
  return Number(s.flags[`eliteWin_${sceneId}`] ?? 0);
}

export function noteEliteWin(s: GameState, sceneId: string): void {
  s.flags[`eliteWin_${sceneId}`] = eliteWins(s, sceneId) + 1;
}

const halfOrBetter = (s: GameState, id: string) => isRetired(s.words[id]) || (s.words[id]?.stage ?? 0) >= 2;

/** The elite this scene would send now, or null. `taken` = word ids already standing on the map. */
export function elitePick(s: GameState, sc: SceneDef, taken: Set<string> = new Set(), t = now(s), rng?: Rng, opts: { rhythm?: boolean } = {}): ElitePick | null {
  if (!has(s.level, 'elite') || sc.type !== 'field' || !sc.words?.length) return null;
  const group = sc.words.map((id) => WORD_BY_ID[id]).filter((w): w is Word => !!w);
  if (!group.length) return null;
  // Words that can stand in a fight now: eligible, not retired, not waiting for verification, not on the map.
  const ok = (w: Word) => eligible(s, w) && !isRetired(s.words[w.id]) && !pendingToday(s.words[w.id], t) && !needsVerify(s, w, t) && !taken.has(w.id);
  const usable = group.filter(ok);
  if (usable.length < CONFIG.elite.segs) return null;
  const beaten = eliteWins(s, sc.id) > 0;
  const finish = (pick: ElitePick) => withRule(s, withChallenge(s, sc, pick, taken, rng), rng);
  if (!beaten) {
    const half = group.filter((w) => halfOrBetter(s, w.id)).length;
    if (half >= Math.ceil(group.length * CONFIG.elite.half)) {
      // Not written yet first, then the lowest stage; list order breaks ties (stable sort).
      const rank = (w: Word) => ((s.words[w.id]?.write ?? 0) > 0 ? 10 : 0) + (s.words[w.id]?.stage ?? 0);
      const words = quietOnes([...usable].sort((a, b) => rank(a) - rank(b)), CONFIG.elite.segs);
      return finish({ scene: sc.id, words: words.map((w) => w.id), review: false });
    }
  } else {
    // 复习精英 (游戏设计 六, 2026-11-24): only words that relapsed into review monsters count, not learning respawns.
    const due = usable.filter((w) => reviewMon(s.words[w.id], t)).sort((a, b) => (s.words[a.id]?.due ?? 0) - (s.words[b.id]?.due ?? 0));
    if (due.length >= CONFIG.elite.due) return finish({ scene: sc.id, words: quietOnes(due, CONFIG.elite.segs).map((w) => w.id), review: true });
  }
  if (!opts.rhythm) return null;
  // 精英 2.0 按节奏 (1.0.79): neither condition holds, but 12–15 field wins have passed. Any three words of this
  // scene's group you have met and that can stand in a fight now; due ones first, then the lowest stage.
  const met = usable.filter((w) => !!s.words[w.id]);
  if (met.length < CONFIG.elite.segs) return null;
  const dueAt = (w: Word) => ((s.words[w.id]?.due ?? Infinity) <= t ? 0 : 1);
  const words = quietOnes([...met].sort((a, b) => dueAt(a) - dueAt(b) || (s.words[a.id]?.stage ?? 0) - (s.words[b.id]?.stage ?? 0)), CONFIG.elite.segs);
  return { ...finish({ scene: sc.id, words: words.map((w) => w.id), review: beaten }), rhythm: true };
}

/** 精英 2.0 (1.0.79): a rule that fits the three words (they may swap places for it). Without an rng (tests that
 *  only look at the words) the elite stays plain. */
function withRule(s: GameState, pick: ElitePick, rng?: Rng): ElitePick {
  if (!rng) return pick;
  const ws = pick.words.map((id) => WORD_BY_ID[id]).filter((w): w is Word => !!w);
  if (ws.length !== pick.words.length) return pick;
  const r = assignRule(s.level, ws, rng, pick.challengeSeg !== undefined, recentRules(s));
  return { ...pick, words: r.words.map((w) => w.id), rule: r.rule };
}

/** The rules of the last two elites that came (so the next one tries another). */
export function recentRules(s: GameState): EliteRule[] {
  return String(s.flags.eliteRecent ?? '').split(',').filter(Boolean) as EliteRule[];
}

/** An elite came onto the map: remember its rule. */
export function noteEliteRule(s: GameState, rule: EliteRule | null | undefined): void {
  if (!rule) return;
  s.flags.eliteRecent = [rule, ...recentRules(s).filter((x) => x !== rule)].slice(0, 2).join(',');
}

// ── 精英 2.0 按节奏 (1.0.79): every 12–15 field wins, the next refill sends an elite to the field you are in. ──

export const ELITE_RHYTHM = { min: 12, max: 15 };

/** Field wins since the last elite, and how many this round needs (rolled 12–15 when it starts). */
export function rhythmState(s: GameState): { wins: number; need: number } {
  return { wins: Number(s.flags.eliteTick ?? 0), need: Number(s.flags.eliteNext ?? ELITE_RHYTHM.min) };
}

export function rhythmDue(s: GameState): boolean {
  if (!has(s.level, 'elite')) return false;
  const r = rhythmState(s);
  return r.wins >= r.need;
}

/** A field fight won (not an elite, echo, rare, sentence monster, lesson, dungeon or rift: the caller filters). */
export function noteFieldWin(s: GameState, rng: () => number): void {
  if (!has(s.level, 'elite')) return;
  if (s.flags.eliteNext === undefined) s.flags.eliteNext = rollNeed(rng);
  s.flags.eliteTick = Number(s.flags.eliteTick ?? 0) + 1;
}

/** An elite came (by the rhythm or on its own): the count starts again. */
export function resetRhythm(s: GameState, rng: () => number): void {
  s.flags.eliteTick = 0;
  s.flags.eliteNext = rollNeed(rng);
}

const rollNeed = (rng: () => number) => ELITE_RHYTHM.min + Math.floor(rng() * (ELITE_RHYTHM.max - ELITE_RHYTHM.min + 1));

// ── 精英 2.0 专属奖励 (1.0.79): the first 3 elites a day bring an iron chest. ──

export const ELITE_DAILY_IRON = 3;

/** Elites beaten today (in-game day, 04:00). */
export function eliteToday(s: GameState, t = now(s)): number {
  return s.flags.eliteDay === dayKey(t) ? Number(s.flags.eliteDayN ?? 0) : 0;
}

export function noteEliteToday(s: GameState, t = now(s)): void {
  const k = dayKey(t);
  s.flags.eliteDayN = (s.flags.eliteDay === k ? Number(s.flags.eliteDayN ?? 0) : 0) + 1;
  s.flags.eliteDay = k;
}
