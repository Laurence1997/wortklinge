// 重铸石 (游戏设计 九「重铸石」, 1.0.121, Lucas 2026-12-25): one stone changes one line (副词缀) of one piece of gear, once. It
// comes only out of elites' chests, on top of what they hold anyway, and using it takes one German sentence written from
// the Chinese. 铁匠打造 and 拓印 stay cut: this is the only thing it does, and wearing gear stays free.
//   right               two new lines beside the old one, the player takes one of the three
//   a slip or two       one new line beside the old one
//   wrong               the stone stays; the right sentence is shown, then another one comes, as often as you like
// The stone is spent when the new lines appear. They wait in the save: leaving or reloading neither loses nor rolls them again.

import { WORD_BY_ID, WORDS } from '../data/words';
import { sentencesWithZh } from './cloze';
import { CONFIG } from './config';
import { cuesOf } from './cues';
import type { ForgeSave } from './forge';
import { usesWord } from './journal';
import { AFFIX_RANGE, affixRange } from './loot';
import { masteryAffix } from './mastery';
import { readSentence, type Reading } from './readSentence';
import { between, shuffle, type Rng } from './rng';
import { setAffix } from './sets';
import { reviewedByWriting } from './srs';
import type { GameState } from './state';
import type { Affix, AffixKey, Item, Word } from './types';
import { countKind, nextKinds, wholeFor, type Whole, type WholeCtx } from './whole';
import type { ReadResult } from './written';

/** The three chests an elite can leave (1.0.118: 暗铁、苍银、水晶). */
export type StoneChest = 'dark' | 'silver' | 'crystal';

export const REFORGE = {
  from: 17,
  /** The chance that an elite's chest holds a stone. */
  chance: { dark: 0.1, silver: 0.25, crystal: 1 } satisfies Record<StoneChest, number>,
  /** At most this from a boss in the rift: its deep floors leave nothing but crystal chests. */
  rift: 0.25,
  /** After this many in a row without one the next has one. */
  dry: 7,
  /** New lines for a sentence that is right, and for one with a slip. */
  lines: { right: 2, near: 1 },
  /** This many words asked last do not come again: their sentences have just been shown. */
  recent: 10,
};

/** New lines waiting for a choice: line `line` of item `item` stays, or becomes one of these. */
export interface NewLines {
  item: string;
  line: number;
  options: Affix[];
}

const forge = (s: GameState): ForgeSave => (s.forge ??= {});
export const stones = (s: Pick<GameState, 'forge'>): number => Math.max(0, s.forge?.stones ?? 0);

// ---- 从哪里来 ------------------------------------------------------------------------------------------------------

/** An elite's chest opens: does it hold a stone? The first one from level 17 does, also in an old save. `rift`: a boss in the
 *  rift left it. The chest has to say so, because it is opened after the run. */
export function rollStone(s: GameState, kind: StoneChest, rng: Rng, rift = false): boolean {
  if (s.level < REFORGE.from) return false;
  const f = forge(s);
  const p = Math.min(REFORGE.chance[kind], rift ? REFORGE.rift : 1);
  const got = rng() < p || f.stoneDry === undefined || f.stoneDry >= REFORGE.dry;
  f.stoneDry = got ? 0 : (f.stoneDry ?? 0) + 1;
  if (got) f.stones = stones(s) + 1;
  return got;
}

// ---- 新词缀 --------------------------------------------------------------------------------------------------------

/** What each kind adds up to at most over everything worn; the others have no cap. */
const CAPS: Partial<Record<AffixKey, number>> = { dmg: CONFIG.gear.dmgAffixCap, xp: 0.3, dropRate: 1, wrongDmgReduce: 0.8 };
const KINDS = Object.keys(AFFIX_RANGE) as AffixKey[];
const cents = (x: number) => Math.round(x * 100);

/** Has it a line that can be changed? White gear has none, unidentified gear does not show them yet. */
export const canReforge = (it: Item): boolean => !it.unidentified && it.affixes.length > 0;

/** How much of a kind this line could still add before the cap: what the rest of your gear has is taken off, with this
 *  piece in its own slot, whether you wear it or not. */
function room(s: GameState, it: Item, line: number, key: AffixKey): number {
  const cap = CAPS[key];
  if (cap === undefined) return Infinity;
  const equipped = { ...s.equipped, [it.slot]: it };
  const worn = Object.values(equipped).filter((x): x is Item => !!x && !x.unidentified);
  let t = 0;
  for (const x of worn) x.affixes.forEach((a, i) => (t += a.key === key && !(x === it && i === line) ? a.value : 0));
  // 言灵精通 and 2 pieces of a set count towards these caps, except for damage, where they come on top; glasses take off the
  // same wrong answers.
  if (key !== 'dmg') t += masteryAffix(s.flags, key) + setAffix({ equipped }, key);
  if (key === 'wrongDmgReduce') t += worn.find((x) => x.slot === 'glasses')?.main ?? 0;
  return Math.max(0, cap - t);
}

/** How much of a line counts: less than it says once its kind is over the cap. */
export function counted(s: GameState, it: Item, line: number): number {
  const a = it.affixes[line];
  return Math.min(a.value, cents(room(s, it, line, a.key)) / 100);
}

/** What can come out for this line, each kind with its range. Nothing useless: no kind the piece has on another line, the
 *  same kind only higher, and nothing that would go over a cap. */
function choices(s: GameState, it: Item, line: number): Array<[key: AffixKey, lo: number, hi: number]> {
  const old = it.affixes[line];
  return KINDS.flatMap((k): Array<[AffixKey, number, number]> => {
    if (it.affixes.some((a, i) => i !== line && a.key === k)) return [];
    const [min, max] = affixRange(k, it.quality).map(cents);
    const lo = k === old.key ? Math.max(min, cents(old.value) + 1) : min, hi = Math.min(max, cents(room(s, it, line, k)));
    return lo <= hi ? [[k, lo, hi]] : [];
  });
}

/** `n` new lines of different kinds (fewer when there are not that many left). */
export function rollLines(s: GameState, it: Item, line: number, n: number, rng: Rng): Affix[] {
  return shuffle(rng, choices(s, it, line))
    .slice(0, n)
    .map(([key, lo, hi]) => ({ key, value: Math.round(between(rng, lo, hi)) / 100 }));
}

/** A piece of gear you wear or carry. */
export const gearById = (s: GameState, id: string): Item | undefined => [...Object.values(s.equipped), ...s.bag].find((x) => x?.id === id);

/** The new lines you have not chosen from yet. When their piece is gone (sold, taken apart) the stone comes back. */
export function waiting(s: GameState): (NewLines & { it: Item }) | null {
  const w = s.forge?.newLines;
  if (!w) return null;
  const it = gearById(s, w.item);
  if (it?.affixes[w.line]) return { ...w, it };
  delete s.forge!.newLines;
  s.forge!.stones = stones(s) + 1;
  return null;
}

/** The sentence is written: the stone is spent and the new lines come. False when there is nothing to do it with. */
export function strike(s: GameState, id: string, line: number, as: ReadResult['as'], rng: Rng): boolean {
  const it = gearById(s, id);
  if (as === 'wrong' || waiting(s) || !stones(s) || !it || !canReforge(it) || !it.affixes[line]) return false;
  const options = rollLines(s, it, line, as === 'near' ? REFORGE.lines.near : REFORGE.lines.right, rng);
  const f = forge(s);
  f.stones = stones(s) - 1;
  f.newLines = { item: id, line, options };
  return true;
}

/** Take new line `n` (from 0), or null: the old one stays. */
export function takeLine(s: GameState, n: number | null): void {
  const w = waiting(s);
  if (!w || (n !== null && !w.options[n])) return;
  if (n !== null) w.it.affixes[w.line] = { ...w.options[n] };
  delete s.forge!.newLines;
}

// ---- 写哪一句 ------------------------------------------------------------------------------------------------------

export interface StoneTask {
  word: Word;
  whole: Whole;
}

/** The word that most needs a review and has a sentence with no grammar or word beyond the player's level. */
export function stoneTask(s: GameState, rng: Rng): StoneTask | null {
  const asked = s.forge?.stoneAsked ?? [];
  const ctx: WholeCtx = { level: s.level, met: (id) => !!s.words[id], seen: () => false, rng, exam: true };
  const kinds = nextKinds(String(s.flags.wholeDone ?? ''));
  const fit = (w: Word | undefined): w is Word => !!w && w.pos !== 'phr' && !w.digit;
  const known = Object.keys(s.words)
    .map((id) => WORD_BY_ID[id])
    .filter(fit)
    .sort((a, b) => s.words[a.id].due - s.words[b.id].due);
  const late = (w: Word) => asked.includes(w.id);
  // Hardly any words met (a save set to a level by hand): one from the first region.
  for (const w of [...known.filter((x) => !late(x)), ...known.filter(late), ...WORDS.filter((x) => fit(x) && (x.region ?? 1) === 1)]) {
    const whole = wholeFor(w, kinds, ctx);
    if (whole && whole.answer.split(' ').length > 2) return { word: w, whole }; // Kein Problem! is no sentence to write
  }
  return null;
}

/** Any right way to say it counts; nothing asks for the word itself. */
export function readStone(t: StoneTask, input: string): Reading {
  const { answer, zh, conj, front } = t.whole;
  return readSentence(input, { answer, zh, conj, front, alts: sentencesWithZh(zh) });
}

/** The words of our own sentence. */
export const stoneWords = (t: StoneTask): Word[] => cuesOf(t.whole.answer).cues.flatMap((x) => x.w ?? []);

/** The sentence is read, and with that its answer is out. True when it counted as a review of the word (写对就算复习): it
 *  stands in the sentence, and not only the player says that is right. */
export function stoneWritten(s: GameState, t: StoneTask, input: string, as: ReadResult['as']): boolean {
  const f = forge(s);
  f.stoneAsked = [...(f.stoneAsked ?? []).filter((id) => id !== t.word.id), t.word.id].slice(-REFORGE.recent);
  s.flags.wholeDone = countKind(String(s.flags.wholeDone ?? ''), t.whole.kind);
  return (as === 'right' || as === 'near') && usesWord(input, t.word) && reviewedByWriting(s, t.word);
}
