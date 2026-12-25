// 野外精英 · 场景精英 (游戏设计「野外精英：场景精英」, Lucas 2026-11-23).
// An elite is a three-part quiz on one field scene: it carries three of the scene's words and asks (ELITE_PARTS)
// ① the word written → ② its other forms and its sentences → ③ a sentence of your own, never the same thing twice.
// Each part is one same-level monster's HP of that word.
// When: one after every 10–15 monsters beaten (Lucas 2026-12-25「刷10-15个普通怪会出精英怪，精英怪宝箱才可能掉装备」,
// 1.0.118). Gear is only farmed from its chest, so one always has to come: `eliteFor` ends with words from anywhere you
// have been, however many you have retired. A scene with half of its group at 半名 and no elite yet, or with 3+ group words
// back as review monsters, is asked first.

import { CONFIG } from './config';
import { isRetired, kindOf, needsVerify, pendingToday, reviewMon } from './srs';
import { now, type GameState } from './state';
import type { Word } from './types';
import { has } from './unlocks';
import { eligible } from './spawn';
import { erodeOpen } from './erosion';
import type { SceneDef } from '../data/world';
import { WORDS, WORD_BY_ID } from '../data/words';
import { pickChallenge } from './challenge';
import type { Rng } from './rng';
import { assignRule, type EliteRule } from './eliteRules';
import { quietOnes, sayEachOther } from './askOrder';
import { isPattern } from './satzmuster';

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
}

/** 场景精英 3rd part: 30% of the time a word from the scene's challenge pool (rev 342). */
export const ELITE_CHALLENGE = 0.3;

function withChallenge(s: GameState, sc: SceneDef, pick: ElitePick, taken: Set<string>, rng?: Rng): ElitePick {
  if (!rng || !sc.zone || rng() >= ELITE_CHALLENGE) return pick;
  const seg = CONFIG.elite.segs - 1;
  const c = pickChallenge(s, sc.zone, 1, new Set([...taken, ...pick.words]), rng).find((w) => eligible(s, w) && !isPattern(w) && !pick.words.some((id) => sayEachOther(WORD_BY_ID[id], w)));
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

/** A word you have fought (a 推定会 one was only guessed) and are not done with. */
const met = (s: GameState, w: Word): boolean => {
  const p = s.words[w.id];
  return !!p && !p.placed && !p.retired;
};

/** Seen in the last few minutes: another elite word is better. Asked again at once it would only be copied down. */
const JUST_SEEN = 5 * 60 * 1000;
const justSeen = (s: GameState, w: Word, t: number): boolean => !!s.words[w.id] && t - s.words[w.id].lastSeen < JUST_SEEN;

/** Can stand in an elite now: can be met at all, not on the map, not put off until tomorrow, not due to be verified (that
 *  has a fight of its own). Retired words can, but only `eliteFor` asks for them, last. A sentence pattern never: an elite
 *  asks for a word and its forms, and 「Ab wann / Bis wann …?」 is no word to write down. */
const free = (s: GameState, w: Word, taken: Set<string>, t: number): boolean =>
  !w.tutorial && !isPattern(w) && !taken.has(w.id) && eligible(s, w) && !pendingToday(s.words[w.id], t) && !needsVerify(s, w, t);

/** The words of a scene's elite: its group, and once its segment is open the 蚀变 one. */
function groupWords(s: GameState, sc: SceneDef): Word[] {
  const ids = [...(sc.words ?? []), ...(sc.erodeSeg && erodeOpen(s, sc.erodeSeg) ? sc.eroded ?? [] : [])];
  return ids.map((id) => WORD_BY_ID[id]).filter((w): w is Word => !!w);
}

/** Sort by several numbers, the first that differs decides (list order breaks ties: the sort is stable). */
const by = (key: (w: Word) => number[]) => (a: Word, b: Word) => {
  const x = key(a);
  const y = key(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/** The elite this scene asks for by itself, or null. `taken` = word ids already standing on the map. */
export function elitePick(s: GameState, sc: SceneDef, taken: Set<string> = new Set(), t = now(s), rng?: Rng): ElitePick | null {
  if (!has(s.level, 'elite') || sc.type !== 'field') return null;
  const group = groupWords(s, sc);
  const usable = group.filter((w) => free(s, w, taken, t) && !isRetired(s.words[w.id]));
  if (usable.length < CONFIG.elite.segs) return null;
  const finish = (words: Word[], review: boolean) => withRule(s, withChallenge(s, sc, { scene: sc.id, words: words.map((w) => w.id), review }, taken, rng), rng);
  if (!eliteWins(s, sc.id)) {
    if (group.filter((w) => halfOrBetter(s, w.id)).length < Math.ceil(group.length * CONFIG.elite.half)) return null;
    // Words you have met, not a minute ago; then not written yet, then the lowest stage.
    const order = by((w) => [met(s, w) ? 0 : 1, justSeen(s, w, t) ? 1 : 0, (s.words[w.id]?.write ?? 0) > 0 ? 1 : 0, s.words[w.id]?.stage ?? 0]);
    return finish(quietOnes([...usable].sort(order), CONFIG.elite.segs), false);
  }
  // 复习精英 (游戏设计 六, 2026-11-24): only words that relapsed into review monsters count, not learning respawns.
  const due = usable.filter((w) => reviewMon(s.words[w.id], t)).sort(by((w) => [s.words[w.id]?.due ?? 0]));
  return due.length >= CONFIG.elite.due ? finish(quietOnes(due, CONFIG.elite.segs), true) : null;
}

/** The elite the rhythm sends into one of these field scenes, the nearest first. One that asks for it by itself, else the
 *  nearest with three words you have met, else the nearest, filled up from its field, the region and the regions before.
 *  Words you fought in the last minutes only when there are no others, then your oldest retired ones. So it comes on every
 *  map, C1 and one you know by heart included. Words you have not met are asked only once you have met ten and too few can
 *  stand here (named at once, they all wait for tomorrow). Null in the first fights of a character who starts past Lv9: it
 *  is still owed and comes some monsters later. */
export function eliteFor(s: GameState, scenes: SceneDef[], taken: Set<string>, t: number, rng: Rng): ElitePick | null {
  const fields = scenes.filter((sc) => sc.type === 'field');
  if (!has(s.level, 'elite') || !fields.length) return null;
  for (const sc of fields) {
    const own = elitePick(s, sc, taken, t, rng);
    if (own) return own;
  }
  const n = CONFIG.elite.segs;
  const send = (sc: SceneDef, ws: Word[]): ElitePick => {
    const words = quietOnes(ws, n);
    return withRule(s, { scene: sc.id, words: words.map((w) => w.id), review: words.every((w) => reviewMon(s.words[w.id], t)) }, rng);
  };
  // Due monsters first (the most overdue), then the lowest stage, then the longest not seen.
  const order = by((w) => (kindOf(s, w, t) === 'due' ? [0, s.words[w.id].due, 0] : [1, s.words[w.id]?.stage ?? 0, s.words[w.id]?.lastSeen ?? 0]));
  const known = (ws: Word[]) => ws.filter((w) => free(s, w, taken, t) && met(s, w)).sort(order);
  const first = fields[0];
  const near = WORDS.filter((w) => (w.region ?? 1) <= first.region && free(s, w, taken, t));
  const here = (w: Word) => (w.zone === first.zone ? 0 : 1 + first.region - (w.region ?? 1)); // then the region before, …
  const all = [...new Set([...known(groupWords(s, first)), ...known(near).sort(by((w) => [here(w)]))])];
  for (const old of [true, false]) {
    const ok = (w: Word) => !old || !justSeen(s, w, t);
    for (const sc of fields) {
      const ws = known(groupWords(s, sc)).filter(ok);
      if (ws.length >= n) return send(sc, ws);
    }
    if (all.filter(ok).length >= n) return send(first, all.filter(ok));
  }
  const started = Object.values(s.words).filter((p) => !p.placed).length >= ELITE_RHYTHM.min;
  const words = [
    ...all,
    ...near.filter((w) => isRetired(s.words[w.id])).sort(by((w) => [s.words[w.id].retired!])),
    ...(started ? near.filter((w) => !met(s, w) && !isRetired(s.words[w.id])).sort(by((w) => [here(w), s.words[w.id] ? 1 : 0])) : []),
  ];
  return words.length >= n ? send(first, words) : null;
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

// ── 按节奏出现 (1.0.118): every 10–15 monsters beaten, one elite. ──────────────────────────────────────────────────

export const ELITE_RHYTHM = { min: 10, max: 15 };

const rollNeed = (rng: () => number) => ELITE_RHYTHM.min + Math.floor(rng() * (ELITE_RHYTHM.max - ELITE_RHYTHM.min + 1));

/** Monsters beaten towards the next elite, and how many it takes this time. */
export function rhythmState(s: GameState): { kills: number; need: number } {
  return { kills: Number(s.flags.eliteTick ?? 0), need: Number(s.flags.eliteNext ?? ELITE_RHYTHM.min) };
}

/** An elite is owed: it stands on the map, or comes with the next refill. It stays owed until one is beaten, so running
 *  away, falling or a reload costs nothing. */
export function rhythmDue(s: GameState): boolean {
  if (!has(s.level, 'elite')) return false;
  const r = rhythmState(s);
  return r.kills >= r.need;
}

/** A monster fell that counts (applyWin says which). The first elite comes at once when they open (9 级). */
export function noteKill(s: GameState): void {
  if (!has(s.level, 'elite')) return;
  s.flags.eliteNext ??= 1;
  s.flags.eliteTick = Number(s.flags.eliteTick ?? 0) + 1;
}

/** An elite is beaten: a new round starts. Monsters beaten beyond what it took count towards it, up to one more elite. */
export function eliteBeaten(s: GameState, rng: () => number): void {
  const r = rhythmState(s);
  const need = rollNeed(rng);
  s.flags.eliteNext = need;
  s.flags.eliteTick = Math.min(Math.max(0, r.kills - r.need), need);
  delete s.flags.eliteSaid; // the next one is announced again (WorldScene.placeElite)
}
