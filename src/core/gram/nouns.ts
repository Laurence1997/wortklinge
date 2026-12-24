// What a noun in a sentence is (1.0.110): its gender, one or many, and the case, from the word list and the word in front
// of it. kein / mein (realDet.ts), the adjective endings (adj.ts) and dieser (basics.ts) ask for forms of the example
// sentences themselves; this is how they know which rule a form shows.

import { articlesOf, gendersOf, likeAdjective, pluralsOf } from '../bothRight';
import { genitiveSlot } from '../cloze';
import type { Word } from '../types';
import { WORDS, genderOf, objForms } from '../../data/words';

export type G = 'm' | 'f' | 'n' | 'pl';
export type NCase = 'nom' | 'acc' | 'dat' | 'gen';
type Table = Record<G, Record<NCase, string>>;

/** ein-type endings: ein, kein, mein … */
export const EIN_END: Table = {
  m: { nom: '', acc: 'en', dat: 'em', gen: 'es' },
  f: { nom: 'e', acc: 'e', dat: 'er', gen: 'er' },
  n: { nom: '', acc: '', dat: 'em', gen: 'es' },
  pl: { nom: 'e', acc: 'e', dat: 'en', gen: 'er' },
};
/** der-type endings: dieser, jeder, welcher; der itself as d- + ending. */
export const DER_END: Table = {
  m: { nom: 'er', acc: 'en', dat: 'em', gen: 'es' },
  f: { nom: 'e', acc: 'e', dat: 'er', gen: 'er' },
  n: { nom: 'es', acc: 'es', dat: 'em', gen: 'es' },
  pl: { nom: 'e', acc: 'e', dat: 'en', gen: 'er' },
};

export interface Reading {
  w: Word;
  g: G;
  cases: NCase[];
}

/** Nouns whose plural means something else, or that nobody uses in it: «meine Willen» is no second answer. */
const ONE_ONLY = new Set(
  ('Name Vorname Nachname Wille Körper Rücken Rasen Schimmer Millimeter Händchen Wasser Hühnchen Mittagessen Abendessen Frühstück Essen Tropfen Titel Ex Glaube Magen Hunger Durst ' +
    'Ärger Sommer Winter Herbst Frühling Nacken Hintern Daumen Kleber Ketchup Zucker Pfeffer Regen Schatten Frieden Glauben Lebenslauf Süden Norden Osten Westen Käse').split(' '),
);
const ALWAYS_MANY = new Set('Möbel Lebensmittel Eltern Geschwister Ferien Leute'.split(' '));
/** Feminine nouns that are no words of the list but look like the plural of one: die Leiter (der Leiter), die Herde (der Herd). */
const NOT_PLURAL = new Set(['Leiter', 'Herde']);

let table: Map<string, Reading[]> | null = null;

/** Every form of every noun of the word list, with the gender (pl for the plural) and the cases it can stand in. */
function nounForms(): Map<string, Reading[]> {
  if (table) return table;
  table = new Map();
  const add = (form: string, w: Word, g: G, cases: NCase[]) => {
    const list = table!.get(form) ?? [];
    const same = list.find((r) => r.w === w && r.g === g);
    if (same) same.cases = [...new Set([...same.cases, ...cases])];
    else list.push({ w, g, cases });
    table!.set(form, list);
  };
  const singular = (w: Word, g: 'm' | 'f' | 'n', as: Word) => {
    if (likeAdjective(w) && g === 'f') {
      // die Bekannte, mit einer Bekannten
      add(w.de, w, g, ['nom', 'acc']);
      return add(`${w.de}n`, w, g, ['dat', 'gen']);
    }
    add(w.de, w, g, ['nom']);
    if (likeAdjective(w)) add(`${w.de}r`, w, g, ['nom']); // ein Bekannter
    const obj = objForms(as);
    for (const f of obj) add(f, w, g, ['acc', 'dat']);
    if (g === 'f') add(w.de, w, g, ['gen']);
    else for (const f of [`${w.de}s`, `${w.de}es`, `${w.de}ses`, ...obj.filter((f) => f !== w.de).flatMap((f) => [f, `${f}s`])]) add(f, w, g, ['gen']);
  };
  for (const w of WORDS) {
    if (w.pos !== 'n' || w.de.includes(' ')) continue;
    const g = genderOf(w) as G | null;
    if (!g) continue;
    // der / das Laptop: both genders, the one we show first (1.0.111).
    if (g !== 'pl') gendersOf(w).forEach((x, i) => singular(w, x, { ...w, art: articlesOf(w)[i] }));
    for (const pl of g === 'pl' ? [w.de] : pluralsOf(w)) {
      add(pl, w, 'pl', ['nom', 'acc', 'gen']);
      add(/[ns]$/.test(pl) || !/(e|el|er)$/.test(pl) ? pl : `${pl}n`, w, 'pl', ['dat']);
    }
  }
  return table;
}

/** The readings of a noun as it is written; a compound that is not listed goes by its last part (Muttersprache → Sprache). */
export function readings(noun: string): Reading[] {
  const all = nounForms();
  const own = all.get(noun);
  if (own) return own;
  for (let i = 2; i <= noun.length - 4; i++) {
    const tail = noun[i].toUpperCase() + noun.slice(i + 1);
    const hit = all.get(tail);
    if (hit && noun[i] === noun[i].toLowerCase()) return hit;
  }
  return [];
}

const ACC_PREP = /(^|\s)(für|ohne|gegen|durch|um|bis)$/i;
const DAT_PREP = /(^|\s)(mit|bei|von|zu|nach|aus|seit|außer|gegenüber)$/i;
const TWO_WAY = /(^|\s)(in|an|auf|über|unter|vor|hinter|neben|zwischen)$/i;
/** sein, heißen, bleiben: the noun behind them is a nominative, and the verb shows one or many (Das sind meine Koffer). */
const COPULA = /(^|\s)(bin|bist|ist|sind|seid|war|warst|waren|wart|wäre|wären|sei|heiße|heißt|heißen|bleibe|bleibst|bleibt|bleiben)(?=\s|$)/i;
/** Hier liegt kein Messer: behind these the noun is the subject. */
const THERE = /(^|\s)(liegt|liegen|steht|stehen|hängt|hängen|fehlt|fehlen|fährt|fahren|kommt|kommen)$/i;
const WERDEN = /(^|\s)(werde|wirst|wird|werden|werdet|wurde|wurden)(?=\s|$)/i;
/** Pronouns that can only be the subject (sie and ihr only as the first word), and es gibt: the noun beside them is an object. */
const SUBJECT = /(^|\s)(ich|du|er|wir|man)(?=\s|$)|^(sie|ihr)\s|(^|\s)(es (gibt|gab)|(gibt|gab) es)(?=\s|$)/i;

export interface NounSlot {
  w: Word;
  g: G;
  /** null: nominative or accusative, the sentence doesn't show which (the form is the same). */
  c: NCase | null;
}

/** One noun with its determiner in a sentence. `before`: everything in front of the determiner, `rest`: everything behind
 *  the noun; `end`: the determiner's ending in `ends`. null = the noun is not known or doesn't fit the ending. */
export function nounSlot(ends: Table, end: string, noun: string, before: string, rest: string): NounSlot | null {
  const lead = before.trim();
  // «in dieser Herde»: no genitive behind a preposition of the other cases, so this is not the plural of der Herd.
  const noGen = ACC_PREP.test(lead) || DAT_PREP.test(lead) || TWO_WAY.test(lead);
  const fits = readings(noun)
    .map((r) => ({ ...r, cases: r.cases.filter((c) => ends[r.g][c] === end && !(noGen && c === 'gen')) }))
    .filter((r) => r.cases.length && !(r.g === 'pl' && NOT_PLURAL.has(noun)));
  if (!fits.length) return null;
  const from = Math.max(...[',', ';', ':', '.', '!', '?', '–'].map((x) => lead.lastIndexOf(x))) + 1;
  const head = lead.slice(from).trim();
  const stop = rest.search(/[,;:.!?–]/);
  const clause = `${head} ${stop < 0 ? rest : rest.slice(0, stop)}`.trim();
  // meinen Wagen: the accusative singular, behind a dative preposition the plural.
  const datPl = fits.find((r) => r.g === 'pl' && r.cases[0] === 'dat');
  const accSg = fits.find((r) => r.g === 'm' && r.cases[0] === 'acc');
  const r = datPl && accSg ? (DAT_PREP.test(lead) ? datPl : accSg) : fits[0];
  let c: NCase | null = r.cases.length === 1 ? r.cases[0] : null;
  if (r.cases.includes('gen') && r.cases.includes('dat')) c = genitiveSlot(before, rest) ? 'gen' : 'dat';
  else if (!c && (ACC_PREP.test(lead) || TWO_WAY.test(lead))) c = 'acc';
  else if (!c && (COPULA.test(clause) || THERE.test(head) || (!head && !SUBJECT.test(clause)))) c = 'nom';
  else if (!c && SUBJECT.test(clause) && !WERDEN.test(clause)) c = 'acc';
  return { w: r.w, g: r.g, c };
}

/** The same letters in the other number (der Koffer, die Koffer), when both make sense: its gender column, or null. */
export function twin(x: NounSlot, noun: string): { g: G; cases: NCase[] } | null {
  if (x.w.plOnly || ONE_ONLY.has(x.w.de) || ALWAYS_MANY.has(x.w.pl ?? '')) return null;
  const g = x.g === 'pl' ? (genderOf(x.w) as G) : 'pl';
  // die Joghurt, die Bonus: right as plurals, but nobody means them here. (Schwimmbecken goes by Becken.)
  if (g === 'pl' && !noun.toLowerCase().endsWith((x.w.pl ?? '-').toLowerCase())) return null;
  return readings(noun).find((r) => r.w === x.w && r.g === g) ?? null;
}

/** The noun with its article, for a noun that is not the monster's own (its gender may be new): «；die Zeit», «；复数». */
export function nounNote(x: NounSlot, noun: string, w: Word): string {
  if (x.w.id === w.id) return '';
  if (x.g === 'pl') return `；${noun} 是复数`;
  return x.w.de === noun ? `；${{ m: 'der', f: 'die', n: 'das' }[x.g]} ${noun}` : `；${noun} 是${{ m: '阳性', f: '阴性', n: '中性' }[x.g]}`;
}
