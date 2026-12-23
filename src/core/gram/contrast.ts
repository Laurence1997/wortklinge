// 词族秘境 「这两句该用哪个」 (游戏设计 四, 2026-11-25): two sentences of two related words, which form goes where.
// 1.0.110: only a pair with one right order is asked. Either the forms decide (den Abfall doesn't fit behind «mit»), or,
// where both orders would be good German, the two Chinese lines under the question do (准时 / 不准时). Near-synonyms
// with the same Chinese in the same form (den Abfall / den Müll) have two right orders and are left out.

import { WORD_BY_ID } from '../../data/words';
import { zhSenses } from '../dedef';
import { EXAMPLES, parse, pluralSlot, slotCase } from '../cloze';
import { shuffle, type Rng } from '../rng';
import type { Word } from '../types';
import { formsOf } from './weil';

export type Slot = NonNullable<ReturnType<typeof parse>>;

export function slotsOf(w: Word): Slot[] {
  return (EXAMPLES[w.id] ?? []).map(parse).filter((x): x is Slot => !!x && !!x.blank.trim());
}

type G = 'm' | 'f' | 'n' | 'pl';
const DET = /^(d(er|ie|as|en|em|es)|(d?ein|kein|mein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?|(dies|jed|jen|welch|manch|solch)(e|en|em|er|es))$/i;
/** im, zum, zur …: the article sits in the preposition, so only the bare noun follows. */
const MELTED: Record<string, G[]> = { im: ['m', 'n'], am: ['m', 'n'], zum: ['m', 'n'], vom: ['m', 'n'], beim: ['m', 'n'], ins: ['n'], ans: ['n'], aufs: ['n'], fürs: ['n'], ums: ['n'], durchs: ['n'], übers: ['n'], zur: ['f'] };

type Row = Partial<Record<G, string>>;
const DER: Record<string, Row> = { der: { m: 'nom', f: 'dat gen', pl: 'gen' }, die: { f: 'nom acc', pl: 'nom acc' }, das: { n: 'nom acc' }, den: { m: 'acc', pl: 'dat' }, dem: { m: 'dat', n: 'dat' }, des: { m: 'gen', n: 'gen' } };
/** dieser, jeder, welcher … */
const DIESER: Record<string, Row> = { er: DER.der, e: DER.die, es: { n: 'nom acc gen', m: 'gen' }, en: DER.den, em: DER.dem };
/** ein, kein, mein … */
const EIN: Record<string, Row> = { '': { m: 'nom', n: 'nom acc' }, e: DER.die, en: DER.den, em: DER.dem, er: { f: 'dat gen', pl: 'gen' }, es: DER.des };

/** The cases a determiner can stand for in front of a noun of this gender. */
function casesOf(det: string, g: G): Set<string> {
  const d = det.toLowerCase();
  const m = /^(dies|jed|jen|welch|manch|solch)(e|en|em|er|es)$/.exec(d);
  const k = /^(d?ein|kein|mein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/.exec(d);
  const row = DER[d] ?? (m ? DIESER[m[2]] : k ? EIN[k[2] ?? ''] : undefined);
  return new Set((row?.[g] ?? '').split(' ').filter(Boolean));
}

const genderIn = (w: Word, p: Slot): G | null => (pluralSlot(w, p) ? 'pl' : w.art === 'der' ? 'm' : w.art === 'die' ? 'f' : w.art === 'das' ? 'n' : null);
const lastWord = (s: string) => (s.trim().split(/\s+/).pop() ?? '').toLowerCase().replace(/^[„"(]+/, '');

/** Whether the noun phrase of (w, p) could stand in the slot of (o, q); true where it can't be told. */
function nounFits(w: Word, p: Slot, o: Word, q: Slot): boolean {
  const det = p.blank.trim().split(/\s+/)[0];
  const has = DET.test(det);
  const left = lastWord(q.before);
  if (has && (MELTED[left] || DET.test(left))) return false; // im der Kühlschrank
  const g = genderIn(w, p);
  if (!g) return true;
  if (!has) return !MELTED[left] || g === 'pl' || MELTED[left].includes(g);
  const og = genderIn(o, q);
  const odet = q.blank.trim().split(/\s+/)[0];
  if (!og || !DET.test(odet)) return true;
  const known = slotCase(o, q);
  const want = known === 'dat' || known === 'gen' ? new Set<string>([known]) : casesOf(odet, og);
  const mine = casesOf(det, g);
  return !want.size || !mine.size || [...mine].some((c) => want.has(c));
}

/** Whether the form in (w, p) could stand in the slot of (o, q); true where it can't be told. */
function formFits(w: Word, p: Slot, o: Word, q: Slot): boolean {
  if (w.pos === 'n') return nounFits(w, p, o, q);
  if (w.pos === 'v') {
    const a = formsOf(p.blank.trim());
    const b = formsOf(q.blank.trim());
    return !a.size || !b.size || [...a].some((x) => b.has(x));
  }
  if (w.pos === 'adj') {
    const end = (x: Word, s: string) => {
      const f = s.trim().split(/\s+/).pop()!.toLowerCase();
      const base = x.de.toLowerCase();
      return f.startsWith(base) ? f.slice(base.length) : (/(e|en|er|es|em)$/.exec(f)?.[1] ?? null);
    };
    const a = end(w, p.blank), b = end(o, q.blank);
    return a === null || b === null || a === b;
  }
  return !(w.de === 'denn' && o.de === 'weil') && !(w.de === 'weil' && o.de === 'denn');
}

/** Which of a word's senses stand in a Chinese line, the longer one of either word first (不准时 is not 准时). */
function says(zh: string, w: Word, o: Word): { w: boolean; o: boolean } {
  const cut = (x: Word) => zhSenses(x.zh).map((s) => s.replace(/[…的地]+$/, '').replace(/^…+/, '')).filter(Boolean);
  const all = [...cut(w).map((s) => ({ s, k: 'w' as const })), ...cut(o).map((s) => ({ s, k: 'o' as const }))].sort((a, b) => b.s.length - a.s.length);
  const hit = { w: false, o: false };
  let rest = zh;
  for (const { s, k } of all) {
    if (!rest.includes(s)) continue;
    hit[k] = true;
    rest = rest.split(s).join('·');
  }
  return hit;
}

/** Both orders are good German: do the Chinese lines say which word stands where? */
function zhDecides(w: Word, a: Slot, o: Word, b: Slot): boolean {
  const s1 = new Set(zhSenses(w.zh));
  if (zhSenses(o.zh).some((x) => s1.has(x))) return false;
  const x = says(a.zh, w, o), y = says(b.zh, w, o);
  const forA = x.w && !x.o, againstA = x.o && !x.w;
  const forB = y.o && !y.w, againstB = y.w && !y.o;
  return (forA || forB) && !againstA && !againstB;
}

/** Near-synonyms that mean two different things all the same: here the Chinese may settle it as well. */
const TWO_THINGS = new Set(
  'kennen wissen, leben wohnen, Nummer Zahl, bereit fertig, Hut Mütze, Tag Datum, neu frisch, hören zuhören, lernen studieren, neidisch eifersüchtig, Haut Leder, Geschichte Märchen, Mann Ehemann, Frau Ehefrau, abhängig süchtig'
    .split(', ')
    .map((x) => pairKey(...(x.split(' ') as [string, string]))),
);
function pairKey(a: string, b: string): string {
  return [a, b].sort().join('|');
}

/** What settles the order of these two sentences: the forms, the Chinese, or nothing (null: both orders are right). */
export function orderBy(w: Word, a: Slot, o: Word, b: Slot): 'form' | 'zh' | null {
  if (a.blank.toLowerCase() === b.blank.toLowerCase()) return null;
  if (!formFits(w, a, o, b) || !formFits(o, b, w, a)) return 'form';
  return zhDecides(w, a, o, b) ? 'zh' : null;
}

export type RelKind = 'root' | 'syn' | 'look';

/** Two sentences of this word and one of the others with one right order, picked at random; null when there are none. */
export function contrastPair(kind: RelKind, w: Word, others: string[], rng: Rng): { a: Slot; o: Word; b: Slot } | null {
  const mine = shuffle(rng, slotsOf(w));
  for (const id of shuffle(rng, others)) {
    const o = WORD_BY_ID[id];
    const zhOk = kind !== 'syn' || TWO_THINGS.has(pairKey(w.de, o.de));
    const theirs = shuffle(rng, slotsOf(o));
    for (const a of mine) {
      const b = theirs.find((x) => {
        const by = orderBy(w, a, o, x);
        return by === 'form' || (by === 'zh' && zhOk);
      });
      if (b) return { a, o, b };
    }
  }
  return null;
}

/** The form of (w, p) as another sentence would write it: big at its start, small inside (a noun is always big), so a
 *  capital never tells which blank it came from. */
export function formIn(w: Word, p: Slot, q: Slot): string {
  const f = p.blank.trim();
  if (p === q) return f;
  const before = q.before.trim();
  if (!before || /[.!?„"]$/.test(before)) return f[0].toUpperCase() + f.slice(1);
  return w.pos === 'n' && !/\s/.test(f) ? f : f[0].toLowerCase() + f.slice(1);
}
