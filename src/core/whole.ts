// 终结技写句子 (游戏设计 六, 1.0.115): which sentence the player writes from the Chinese, and what is given with it.
// Until now a level-5 player wrote whole sentences and one of level 30 to 96 filled two blanks. The other way round:
//   5–29   a short sentence and its words: all of them at first, from 15 only those not in the word book
//   30 on  by turns a sentence from the Chinese, one with a given connector (weil), one with a given opening
//          (Am Wochenende …); up to 9 words at A2, one side clause and 14 words from B1
// The sentences are the word's own examples as they stand. Among them the easiest for this player: grammar that is not
// open yet and words never met count against a sentence.

import { cutMain, otherFronts } from './clauses';
import { EXAMPLES, parse, PREPS } from './cloze';
import { cuesOf, type Cue, type Cues } from './cues';
import { finiteSet } from './finite';
import { chunks, readClause } from './order';
import { pick, type Rng } from './rng';
import type { Word } from './types';
import { normalize } from './grading';

/** full: the level from which it is a full sentence. */
export const WHOLE = { full: 30 };

export type WholeKind = 'short' | 'zh' | 'conj' | 'front';

export interface Whole {
  kind: WholeKind;
  zh: string;
  answer: string;
  /** Shown beside the Chinese: the words in dictionary form, those the player is given. */
  cues: string[];
  /** All of them, for a hint. */
  all: string[];
  /** 用完成时 · 主句用过去式，从句用过去完成时: what the Chinese does not tell. */
  tense?: string;
  /** The connector to use. */
  conj?: string;
  /** What the sentence opens with; it stands in the box already. */
  front?: string;
}

export interface WholeCtx {
  level: number;
  /** Is this word in the player's word book? */
  met: (id: string) => boolean;
  /** Has this fight shown the sentence already? */
  seen: (answer: string) => boolean;
  /** It stands on the last result page, or was written there: another sentence comes, or none. */
  given?: (answer: string) => boolean;
  rng: Rng;
  /** 突破试炼: all words are given, the asked one too (nobody can know which of two synonyms is meant), and there is no
   *  sentence rather than one that is too long, has grammar from beyond this level or a word from outside the list. */
  exam?: boolean;
}

/** The connectors that can be asked for and the level that opens them. */
const CONJ: Array<[level: number, conj: string]> = [
  [14, 'aber'], [14, 'denn'], [23, 'weil'], [23, 'dass'], [23, 'wenn'], [45, 'sondern'], [67, 'obwohl'], [67, 'damit'], [71, 'als'], [71, 'bevor'], [71, 'nachdem'], [73, 'ob'],
  [89, 'während'], [89, 'seit'], [89, 'seitdem'], [89, 'bis'], [89, 'sobald'], [89, 'falls'], [89, 'solange'], [89, 'da'], [91, 'sodass'], [121, 'indem'],
];
const SIDE_CLAUSE = /^(weil|dass|wenn|obwohl|damit|als|bevor|nachdem|ob|während|seit|seitdem|bis|sobald|falls|solange|da|sodass|indem)$/;

const SHORT = 6;
const wordsIn = (s: string) => s.split(/\s+/).length;
const commas = (s: string) => s.split(',').length - 1;

interface Line {
  answer: string;
  zh: string;
}
/** The word's sentences that can be written: one sentence, nothing quoted, no figures. */
function lines(w: Word): Line[] {
  const out: Line[] = [];
  for (const l of EXAMPLES[w.id] ?? []) {
    const p = parse(l);
    const answer = p ? (p.before + p.blank + p.after).replace(/\s+/g, ' ').trim() : '';
    if (!p?.zh || !/[.!?]$/.test(answer) || /[.!?:;„“”"()–…\d]/.test(answer.slice(0, -1))) continue;
    out.push({ answer, zh: p.zh });
  }
  return out;
}

/** Grammar in the sentence that is not open yet at this level. */
function ahead(l: Line, c: Cues, level: number): number {
  const s = ` ${l.answer.toLowerCase()} `;
  const before = (from: number, there: boolean) => (level < from && there ? 2 : 0);
  const conj = CONJ.find(([, x]) => new RegExp(`(^ |, )${x} `).test(s));
  return (
    before(15, / (dem|einem|meinem|deinem|seinem|ihrem|unserem|mir|dir|ihm|ihnen|im|am|zum|zur|beim|vom) /.test(s)) +
    before(21, c.tenses.includes('perf')) +
    before(55, / (würde|könnte|hätte|wäre|müsste|dürfte)/.test(s)) +
    before(63, /, ((in|mit|auf|an|zu|von|für) )?(der|die|das|den|dem|denen|deren|dessen|wo|was) (?!.*\?)/.test(s)) +
    before(65, c.tenses.includes('passive')) +
    before(67, / zu [a-zäöüß]+en[ ,.]| (um|ohne|statt) .* [a-zäöüß]*zu[a-zäöüß]+en[ .]/.test(s)) +
    before(71, c.tenses.includes('plusq')) +
    before(81, c.tenses.some((x) => /^(praet|passPast|passPerf)$/.test(x)) || / (des|eines|meines|deines|seines|ihres|unseres) /.test(s)) +
    // Er sagte, er habe …: reported speech.
    before(121, /, (?:dass )?.*\b(sei|seien|habe|könne|müsse|solle|dürfe|wolle|werde|wisse|gebe|komme|gehe)\b/.test(s) && !/, (?:\S+ )*ich /.test(s) && /\b(sag|mein|erzähl|behaupt|glaub|dacht|bericht|erklär|antwort|schrieb|fragt|hieß|wusst)/.test(s)) +
    (conj ? before(conj[0], true) : 0)
  );
}
/** How much harder than plain present-tense German this one is for the player: grammar still ahead, words never met. */
const strain = (l: Line, c: Cues, ctx: WholeCtx): number =>
  ahead(l, c, ctx.level) + c.cues.reduce((n, x) => n + (x.small ? 0 : !x.w ? 1.5 : ctx.met(x.w.id) ? 0 : 1), 0);

/** The connector the sentence turns on: its one side clause (verb last), aber / denn / sondern, um … zu. */
function conjOf(answer: string): [level: number, conj: string] | null {
  if (commas(answer) !== 1) return null;
  const [a, b] = answer.replace(/[.!?]$/, '').split(', ');
  if (/^um /.test(b) && /(^| )zu [a-zäöüß]+en$|[a-zäöüß]zu[a-zäöüß]+en$/.test(b)) return [67, 'um … zu'];
  for (const half of [b, a]) {
    const [first, ...rest] = half.split(' ');
    const row = CONJ.find(([, x]) => x === first.toLowerCase());
    if (!row || rest.length < 2) continue;
    if (SIDE_CLAUSE.test(row[1]) ? finiteSet().has(rest[rest.length - 1].toLowerCase()) : half === b) return row;
  }
  return null;
}

/** No opening to build on: Bitte …, Mir … */
const NO_FRONT = /^(bitte|mir|dir|ihm|ihnen|uns|euch|ihr|es|das|so)$/i;
/** The same sentence with something else than its subject in front, and that something: its own opening, or a time. */
function opened(answer: string, w: Word): { answer: string; front: string } | null {
  if (!/\.$/.test(answer) || commas(answer)) return null;
  const others = otherFronts(answer);
  const p = cutMain(answer);
  if (!p || p.asks) return null;
  const free = (front: string) => !NO_FRONT.test(front) && !cuesOf(`${front}.`).cues.some((c) => c.w === w);
  // Am Sonntag sind …: a preposition opens no subject.
  if (!p.subject) return (others.length || PREPS.has(p.front.split(' ')[0].toLowerCase())) && wordsIn(p.rest) >= 2 && free(p.front) ? { answer, front: p.front } : null;
  const units = readClause(chunks(answer.replace(/\.$/, '')), true, false)?.units ?? [];
  // The last one: Jetzt befindet sich die Bibliothek …, not … befindet die Bibliothek sich.
  for (const o of [...others].reverse()) {
    const q = cutMain(o);
    if (q && !q.subject && free(q.front) && units.some((u) => u.kind === 'time' && u.text[0].toLowerCase() === q.front.toLowerCase())) return { answer: o, front: q.front };
  }
  return null;
}

/** The longest sentence of this kind, and the shortest worth writing. */
function fits(answer: string, kind: WholeKind, level: number): boolean {
  const n = wordsIn(answer);
  if (kind === 'short') return n <= SHORT && !commas(answer);
  if (kind === 'conj') return n <= (level < 81 ? 12 : 16);
  if (level < 81) return n >= 4 && n <= 9 && !commas(answer);
  return level < 121 ? n >= 5 && n <= 14 && commas(answer) <= 1 : n >= 6 && n <= 16;
}

/** What is given beside the Chinese. In a fight the word itself never is: that is what the monster asks for. */
function given(c: Cues, w: Word, ctx: WholeCtx, skip: string): { cues: string[]; all: string[] } {
  const done = new Set(cuesOf(`${skip}.`).cues.map((x) => x.de));
  const rest = c.cues.filter((x) => (ctx.exam || x.w !== w) && !done.has(x.de) && x.de !== skip);
  const names = (l: Cue[]) => [...new Set(l.map((x) => x.de))];
  // Everything at first; then only what is in no word book, and no small words with it.
  return { all: names(rest), cues: names(ctx.level < 15 ? rest : rest.filter((x) => !x.small && !(x.w && ctx.met(x.w.id)))) };
}

/** A sentence that is asked for as it stands (a frame, a template), with the words given beside it. */
export function asWhole(answer: string, zh: string, w: Word, ctx: WholeCtx): Whole {
  const c = cuesOf(answer);
  return { kind: ctx.level < WHOLE.full ? 'short' : 'zh', zh, answer, ...given(c, w, ctx, ''), tense: c.tenseZh };
}

/** One of the word's sentences for this kind of task, or null when it has none that fits. */
export function pickWhole(w: Word, kind: WholeKind, ctx: WholeCtx): Whole | null {
  let rows: Array<Line & Pick<Whole, 'conj' | 'front'>> = lines(w);
  if (kind === 'conj')
    rows = rows.flatMap((l) => {
      const c = conjOf(l.answer);
      return c && ctx.level >= c[0] && normalize(c[1]) !== normalize(w.de) ? [{ ...l, conj: c[1] }] : [];
    });
  if (kind === 'front')
    rows = rows.flatMap((l) => {
      const o = opened(l.answer, w);
      return o ? [{ ...l, ...o }] : [];
    });
  const all = rows.length;
  if (ctx.given) rows = rows.filter((l) => !ctx.given!(l.answer));
  let pool = rows.filter((l) => fits(l.answer, kind, ctx.level));
  // Every word gets a sentence of its own to write; with a connector or an opening only when one fits.
  if (!pool.length && !ctx.exam && (kind === 'short' || kind === 'zh') && rows.length) {
    const n = Math.min(...rows.map((l) => wordsIn(l.answer)));
    pool = rows.filter((l) => wordsIn(l.answer) === n);
    // (Its short one has just been read: a longer one, but not with grammar that is still to come.)
    if (rows.length < all) pool = pool.filter((l) => n <= (kind === 'short' ? SHORT + 3 : 12) && !ahead(l, cuesOf(l.answer), ctx.level));
  }
  const fresh = pool.filter((l) => !ctx.seen(l.answer));
  if (fresh.length) pool = fresh;
  const scored = pool
    .map((l) => {
      const c = cuesOf(l.answer);
      return { l, c, n: strain(l, c, ctx) };
    })
    .filter((x) => !ctx.exam || (!ahead(x.l, x.c, ctx.level) && x.c.cues.every((q) => q.small || q.w)));
  if (!scored.length) return null;
  const least = Math.min(...scored.map((x) => x.n));
  const { l, c } = pick(ctx.rng, scored.filter((x) => x.n <= least + 1));
  return { kind, zh: l.zh, answer: l.answer, ...given(c, w, ctx, l.front ?? l.conj ?? ''), tense: c.tenseZh, conj: l.conj, front: l.front };
}

const KINDS: WholeKind[] = ['conj', 'front', 'zh'];
/** Which kinds come next (from level 30): the one written least so far, so that the rare ones are used whenever a word has
 *  such a sentence. `done`: how often each was written, in the order of KINDS («3|5|12»). */
export function nextKinds(done: string): WholeKind[] {
  const n = done.split('|').map(Number);
  return [...KINDS].sort((a, b) => (n[KINDS.indexOf(a)] || 0) - (n[KINDS.indexOf(b)] || 0));
}
export function countKind(done: string, kind: WholeKind): string {
  const n = done.split('|').map(Number);
  return KINDS.map((k, i) => (n[i] || 0) + (k === kind ? 1 : 0)).join('|');
}

/** The sentence of a finisher: a short one below 30, after that the first of these kinds the word has. */
export function wholeFor(w: Word, kinds: WholeKind[], ctx: WholeCtx): Whole | null {
  for (const k of ctx.level < WHOLE.full ? (['short'] as WholeKind[]) : kinds) {
    const x = pickWhole(w, k, ctx);
    if (x) return x;
  }
  return null;
}

/** The line under the Chinese: 用完成时　关键词：mit · die Arbeit · fahren. (The task line names the connector.) */
export function wholeNote(x: Pick<Whole, 'tense' | 'cues'>): string {
  return [x.tense, x.cues.length && `关键词：${x.cues.join(' · ')}`].filter(Boolean).join('　');
}
