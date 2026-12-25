// A1 写作第一层 (游戏设计 › 词表导入和 A1 写作, 2026-11-22): sentence tasks whose right answers can all be listed,
// so a rule check never calls a right sentence wrong.
//   排句  — the word's example sentence cut into chunks and shuffled; type it whole. The question says which chunk
//           opens it; every order of the rest that is good German counts (order.ts, 1.0.110).
//   槽位造句 — the monster asks (Was brauchst du?); answer with the frame and ANY noun from your wordbook that fits
//           the frame, article and case right. Answers = frame × your nouns of that kind: listable, but you choose.
//   连句  — two short sentences and a joining word (und / oder / aber / denn; later weil / dass / wenn) → one sentence.

import { pluralsOf } from './bothRight';
import { joinedWays, swapClauses } from './clauses';
import { normalize } from './grading';
import { otherWording } from './slotAlt';
import { parse, EXAMPLES } from './cloze';
import { pick, shuffle, type Rng } from './rng';
import { chunks, goodOrders } from './order';
import { expectedSentence, gradeSentence, PATTERNS, sentenceTags, type Pattern } from './sentence';
import type { Word } from './types';
import { LINKS, SUB_LINKS, type LinkRow } from '../data/links';
import { WORDS } from '../data/words';
import { CONJ } from '../data/verbs';

/** Share of cloze slots that become 排句 / 槽位造句 once open (the rest stay normal cloze). */
export const WRITE_CHANCE = { order: 0.25, slot: 0.3, link: 0.35 };
/** 槽位造句: nouns you answered with lately can't be used again until this many others came in between. */
export const SLOT_RECENT = 5;

const key = (v: string) => normalize(v).replace(/\s+/g, ' ').trim();

export { chunks } from './order';

export interface OrderTask {
  /** Chunks in shuffled order (never a right order). */
  shown: string[];
  /** The chunk the sentence opens with (told in the question). */
  first: string;
  answer: string;
  zh: string;
}

/** The example sentences of this word that make a 排句: 3–6 chunks and one way to read them. */
function orderSentences(w: Word): Array<{ full: string; zh: string; cs: string[] }> {
  return (EXAMPLES[w.id] ?? [])
    .map(parse)
    .filter((p): p is NonNullable<typeof p> => !!p && !!p.zh)
    .map((p) => ({ full: (p.before + p.blank + p.after).replace(/\s+/g, ' ').trim(), zh: p.zh }))
    .filter((x) => !/["„“]/.test(x.full))
    .map((x) => ({ ...x, cs: chunks(x.full) }))
    // A sentence whose blocks could also stand otherwise with another meaning (nur, auch, schon) is not asked.
    .filter((x) => x.cs.length >= 3 && x.cs.length <= 6 && !!goodOrders(x.full));
}

/** 排句 for this word: one of its example sentences with 3–6 chunks, or null. `ok` keeps sentences out (asked or shown
 *  in this fight already). */
export function orderTask(w: Word, rng: Rng, ok: (full: string) => boolean = () => true): OrderTask | null {
  const cands = orderSentences(w).filter((x) => ok(x.full));
  if (!cands.length) return null;
  const c = pick(rng, cands);
  return { shown: mixUp(c.cs, c.full, rng), first: firstBlock(c.cs), answer: c.full, zh: c.zh };
}

/** The blocks shuffled, never into an order that is right already. */
export function mixUp(cs: string[], sentence: string, rng: Rng): string[] {
  let shown = shuffle(rng, cs);
  for (let i = 0; i < 8 && gradeOrder(shown.join(' '), sentence); i++) shown = shuffle(rng, cs);
  return gradeOrder(shown.join(' '), sentence) ? [...cs.slice(1), cs[0]] : shown;
}

export const firstBlock = (cs: string[]) => cs[0].replace(/[,;:]$/, '');

/** 排句 is right when the words stand in an order that is good German (punctuation and case don't matter). */
export function gradeOrder(input: string, answer: string): boolean {
  const k = key(input);
  return k === key(answer) || (goodOrders(answer) ?? []).some((o) => key(o) === k);
}
/** …and it is the sentence's own order, not another right one. */
export const ownOrder = (input: string, answer: string) => key(input) === key(answer);

/** 槽位造句 questions per frame: what the monster asks. woist and the plural frames are left out (no question fits). */
export const SLOT_ASK: Partial<Record<Pattern, { de: string; zh: string }>> = {
  moechte: { de: 'Was möchtest du?', zh: '你想要什么？' },
  brauche: { de: 'Was brauchst du?', zh: '你需要什么？' },
  suche: { de: 'Was suchst du?', zh: '你在找什么？' },
  habe: { de: 'Was hast du?', zh: '你有什么？' },
  nehme: { de: 'Was nimmst du?', zh: '你要（买）什么？' },
  moechte0: { de: 'Was möchtest du?', zh: '你想要什么？' },
  brauche0: { de: 'Was brauchst du?', zh: '你需要什么？' },
};

export interface SlotTask {
  pattern: Pattern;
  ask: string;
  askZh: string;
  /** The frame with ___ (Ich brauche ___.). */
  frame: string;
  /** The monster's own noun in that frame, shown when the answer is wrong. */
  answer: string;
}

/** 槽位造句 for this monster: a frame its noun carries that has a question. `ok` keeps frames out (asked already). */
export function slotTask(w: Word, rng: Rng, ok: (p: Pattern) => boolean = () => true): SlotTask | null {
  if (!w.art) return null;
  const pats = sentenceTags(w).filter((p) => SLOT_ASK[p] && ok(p));
  if (!pats.length) return null;
  const p = pick(rng, pats);
  const ask = SLOT_ASK[p]!;
  return { pattern: p, ask: ask.de, askZh: ask.zh, frame: `${PATTERNS[p].lead} ___.`, answer: expectedSentence(w, p) };
}

/** Nouns that fit a frame: the monster's own word, and words from your wordbook carrying the same frame. */
export function slotNouns(pattern: Pattern, known: (w: Word) => boolean, own: Word): Word[] {
  return WORDS.filter((x) => (x.id === own.id || known(x)) && !!x.art && sentenceTags(x).includes(pattern));
}

export interface SlotVerdict {
  ok: boolean;
  /** The noun the player used (when one was recognised). */
  used?: Word;
  /** Used a noun that is still on the 'used lately' list. */
  repeated?: boolean;
  notes: string[];
}

/** Grade 槽位造句: right when the sentence is the frame with one of the fitting nouns, article and case right. */
export function gradeSlot(input: string, t: SlotTask, nouns: Word[], recent: string[] = [], ownId = ''): SlotVerdict {
  const n = key(input);
  // Which noun did they mean? The one whose bare form appears in the answer (longest first: Kleingeld before Geld).
  const byLen = [...nouns].sort((a, b) => b.de.length - a.de.length);
  const used = byLen.find((x) => ` ${n} `.includes(` ${key(x.de)} `) || pluralsOf(x).some((pl) => ` ${n} `.includes(` ${key(pl)} `)));
  // 2026-11-25 (Lucas, 游戏设计 rev 219): the sentence must use this monster's own word (plural and case forms
  // count); another noun, however right, does not hit.
  const own = nouns.find((x) => x.id === ownId);
  if (own && used?.id !== own.id) return { ok: false, used, notes: [`这只怪是 ${own.art} ${own.de}，句子里要用上它：${t.answer}`] };
  if (!used) return { ok: false, notes: [`空里要填能放进「${t.frame}」的名词，比如：${t.answer}`] };
  if (recent.includes(used.id) && used.id !== ownId) {
    return { ok: false, used, repeated: true, notes: [`${used.de} 最近刚用过，换一个词试试（最近用过的 ${SLOT_RECENT} 个先不算）`] };
  }
  const v = gradeSentence(input, used, t.pattern);
  return { ok: v.ok, used, notes: v.ok ? v.notes : v.notes.length ? v.notes : [`正确写法：${expectedSentence(used, t.pattern)}`] };
}

/** 连句: a pair for this word, with only the joining words open at this level. One of the two sentences must use the
 *  target monster's word (rev 234, Lucas 2026-11-25); with no such pair the finisher stays a normal one (null). */
export function linkTask(w: Word, rng: Rng, subOpen: boolean): LinkRow | null {
  const open = LINKS.filter((r) => subOpen || !SUB_LINKS.includes(r.conj));
  if (!open.length) return null;
  const conj = w.pos === 'v' && CONJ[w.de] ? Object.values(CONJ[w.de].forms) : [];
  const forms = [w.de, ...pluralsOf(w), ...conj].map(key);
  const mine = open.filter((r) => forms.some((f) => ` ${key(r.a)} ${key(r.b)} `.includes(` ${f} `)));
  return mine.length ? pick(rng, mine) : null;
}

/** Every way to join the two that counts (1.0.115): the side clause in front, shared words left out, for und / oder also
 *  the other half first. The row's own answer comes first. */
export function linkWays(r: LinkRow): string[] {
  if (r.conj === 'und' || r.conj === 'oder') return [r.answer, ...joinedWays(r.a, r.b, r.conj), ...joinedWays(r.b, r.a, r.conj)];
  if (r.conj === 'aber') return [r.answer, ...joinedWays(r.a, r.b, r.conj)];
  const turned = swapClauses(r.answer);
  return turned ? [r.answer, turned] : [r.answer];
}

export function gradeLink(input: string, r: LinkRow): boolean {
  return linkWays(r).some((x) => key(x) === key(input) || !!otherWording(x, input));
}
