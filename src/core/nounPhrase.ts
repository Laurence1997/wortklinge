/** 冠词颜色 (1.0.108, 游戏设计「冠词颜色」): which words of an answered text carry the noun's colour — the noun and its own
 *  article, with the adjectives between them. A wrong colour would teach a wrong gender, so an article only joins when its
 *  form fits the noun and nothing but adjectives stands between them (「ein Glas Wein」: only Wein is blue); in doubt the
 *  noun is coloured alone. Text in, text out; tested in test/nounPhrase.test.ts, also on every example sentence. */
import { PERFEKT } from '../data/perfekt';
import { genderOf, objForms, WORDS } from '../data/words';
import { gendersOf, likeAdjective, pluralsOf, variantsOf } from './bothRight';
import { pluralSlot } from './cloze';
import { normalize } from './grading';
import type { Word } from './types';

export type Gender = 'm' | 'f' | 'n' | 'pl';

/** A piece of a text and its colour (null = none). */
export interface Piece {
  s: string;
  g: Gender | null;
}

const keyOf = (t: string) => normalize(t).replace(/[^a-z0-9]/g, '');

// ---- articles ----------------------------------------------------------------------------------------

/** kein, mein … 「ihr」 without an ending is left out: before a noun it is as often the pronoun (Trinkt ihr Kaffee?). */
const OWN = '(?:k|m|d|s)ein|unser|euer|eur';
const THIS = 'dies|jen|welch|manch|solch';
const NUMBER = /^(\d+|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf)$/;
/** Words of quantity: an article may still stand in front of them (die zwei Kinder, meine vielen Bücher). */
const COUNT = /^((viel|wenig|einig|mehrer|beid|all)(e|en|er)|paar)$/;

/** The forms, in any case, of the articles that can stand before a noun of each gender. */
const FITS: Record<Gender, RegExp> = {
  m: new RegExp(`^(der(selbe)?|(den|dem|des)(selben)?|im|am|zum|vom|beim|(ein|${OWN})(en|em|es)?|ihr(en|em|es)|(jed|${THIS})(er|en|em|es))$`),
  f: new RegExp(`^(die(selbe)?|der(selben)?|zur|(ein|${OWN}|ihr|jed|${THIS})(e|er))$`),
  n: new RegExp(`^(das(selbe)?|(dem|des)(selben)?|im|ins|am|ans|zum|vom|beim|aufs|fuers|durchs|ums|uebers|(ein|${OWN})(em|es)?|ihr(em|es)|(jed|${THIS})(es|em))$`),
  pl: new RegExp(`^((die|den|der)(selben)?|(${OWN}|ihr|${THIS})(e|en|er))$`),
};
const fits = (det: string, g: Gender): boolean => FITS[g].test(det) || (g === 'pl' && (NUMBER.test(det) || COUNT.test(det)));
const isDet = (k: string): boolean => fits(k, 'm') || fits(k, 'f') || fits(k, 'n') || fits(k, 'pl');
/** Forms no plural has. */
const SINGULAR = new RegExp(`^(dem|des|im|am|ins|ans|zum|zur|vom|beim|aufs|fuers|durchs|ums|uebers|ein(e|en|em|er|es)?|(${OWN}|ihr|jed|${THIS})(em|es))$`);
const DATIVE = /^(mit|von|bei|aus|nach|zu|seit)$/;

/** der Kunde, den Kunden: a masculine noun whose other singular forms look like its plural (not der Staat, der Motor). */
const weak = (w: Word, pl: string): boolean => w.art === 'der' && objForms(w).some((x) => keyOf(x) === pl);

/** The gender a noun form shows behind this article ('' = none), or null when it is not this noun or not its article.
 *  das Laptop is green as der Laptop is blue: the article in the sentence decides (两种都对, 1.0.111). */
function genderBy(t: string, det: string, w: Word, afterDative = false): Gender | null {
  if (likeAdjective(w)) return genderAdj(t, det, w, afterDative);
  for (const x of [w, ...variantsOf(w)]) {
    const g = genderOne(t, det, x, afterDative);
    if (g) return g;
  }
  return null;
}

/** der / die Bekannte: the noun's ending and the article show the gender together (der Bekannte, ein Bekannter: a man; der
 *  Bekannten: a woman; die Bekannten: many). What only the sentence shows — Bekannte, den Bekannten — colourLine asks for. */
function genderAdj(t: string, det: string, w: Word, afterDative: boolean): Gender | null {
  const stem = keyOf(w.de).slice(0, -1);
  const end = t.startsWith(stem) ? t.slice(stem.length) : '';
  if (!/^e[rnm]?$/.test(end)) return null;
  if (NUMBER.test(det) || COUNT.test(det)) return 'pl';
  const own = gendersOf(w);
  const woman = own.includes('f') ? 'f' : null;
  if (!det) return end === 'e' ? own[0] : end === 'en' ? 'pl' : 'm';
  if (end === 'e') return /er$/.test(det) ? 'm' : /e$/.test(det) ? woman : null;
  if (end === 'er') return /ein$|^(unser|euer)$/.test(det) ? 'm' : null;
  if (end !== 'en' || /ein$/.test(det)) return null;
  if (/e$/.test(det)) return 'pl';
  if (/r$/.test(det)) return woman ?? 'pl';
  return afterDative && det !== 'einen' && fits(det, 'pl') ? 'pl' : 'm';
}

function genderOne(t: string, det: string, w: Word, afterDative: boolean): Gender | null {
  const g = genderOf(w) as Gender;
  const de = keyOf(w.de), pl = w.pl ? keyOf(w.pl) : '';
  const one = t === de || t === `${de}s` || t === `${de}es` || t === `${de}n` || t === `${de}en`;
  const many = !!pl && (t === pl || t === `${pl}n`);
  if (!one && !many) return null;
  if (g === 'pl') return !det || fits(det, 'pl') ? 'pl' : null;
  if (!det) return t === de || !many ? g : 'pl';
  if (many && t !== de) {
    if (one && fits(det, g) && (SINGULAR.test(det) || (!afterDative && det.endsWith('en') && weak(w, pl)))) return g;
    return fits(det, 'pl') ? 'pl' : null;
  }
  if (fits(det, g)) return g;
  return many && fits(det, 'pl') ? 'pl' : null;
}

// ---- adjectives --------------------------------------------------------------------------------------

/** Stems the word list does not hold as adjectives of their own. */
const MORE = ['best', 'besser', 'meist', 'naechst', 'hoechst', 'groesst', 'letzt', 'erst', 'zweit', 'dritt', 'viert', 'fuenft', 'eigen', 'ander', 'halb', 'einzig', 'besonder', 'gesamt', 'gleich', 'selb', 'link', 'recht', 'ober', 'unter', 'vorder', 'hinter', 'inner', 'aeusser', 'mittler'];
let stems: Set<string> | null = null;
const known = (): Set<string> =>
  (stems ??= new Set([
    ...MORE,
    ...WORDS.filter((w) => w.pos === 'adj').map((w) => keyOf(w.de)),
    ...WORDS.filter((w) => w.pos === 'v').map((w) => `${keyOf(w.de)}d`), // kommend
    ...Object.values(PERFEKT).map((x) => keyOf(x.pp)), // geschlossen
  ]));

/** An adjective with its ending, as it stands before a noun: guten, besserer, kleinste, dunkle, hohes, geschlossene. */
function adjective(raw: string): boolean {
  const m = /^[a-zäöüß]/.test(raw) ? /^(.{2,}?)(e|en|er|es|em)$/.exec(keyOf(raw)) : null;
  if (!m) return false;
  const base = [m[1], m[1].replace(/er$/, ''), m[1].replace(/e?st$/, '')];
  const plain = (s: string) => s.replace('ae', 'a').replace('oe', 'o').replace('ue', 'u'); // größer → groß, älter → alt
  return base.some((b) => [b, plain(b)].some((s) => [s, `${s}e`, s.replace(/([^e])([lrn])$/, '$1e$2'), s.replace(/^hoh$/, 'hoch')].some((x) => known().has(x))));
}

/** sehr, ganz, so … before an adjective. */
const DEGREE = /^(sehr|ganz|so|zu|besonders|wirklich|ziemlich|aeusserst|voellig|total|recht|echt)$/;

// ---- the noun and what belongs to it -----------------------------------------------------------------

interface Tok {
  s: string;
  at: number;
  key: string;
}
const toksOf = (text: string): Tok[] => [...text.matchAll(/\S+/g)].map((m) => ({ s: m[0], at: m.index!, key: keyOf(m[0]) }));

interface Run {
  from: number;
  to: number;
  g: Gender;
}

/** The run of words that ends in the noun at `end`. */
function runAt(toks: Tok[], end: number, w: Word): Run | null {
  const alone = genderBy(toks[end].key, '', w);
  if (!alone) return null;
  const run: Run = { from: end, to: end, g: alone };
  for (let i = end - 1; i >= Math.max(0, end - 5); i--) {
    const t = toks[i], next = toks[i + 1];
    if (/[.!?;:…“”"»«)\u0000]$/.test(t.s)) break;
    if (isDet(t.key) && !t.s.endsWith(',') && !t.s.startsWith('Paar')) { // ein Paar Stiefel: das Paar
      if (t.key === 'am' && next.key.endsWith('sten')) break; // am liebsten Kaffee
      const g = genderBy(toks[end].key, t.key, w, DATIVE.test(toks[i - 1]?.key ?? ''));
      if (!g) break;
      run.from = i;
      run.g = g;
      if (NUMBER.test(t.key) || COUNT.test(t.key)) continue;
      break;
    }
    if (!adjective(t.s.replace(/,$/, '')) && !(DEGREE.test(t.key) && i + 1 < end && adjective(next.s))) break;
  }
  return run;
}

/** An article on its own (the blank of 「___ kleine Katze」): the run with the noun behind it. */
function runAfter(toks: Tok[], at: number, w: Word): Run | null {
  for (let i = at + 1; i < toks.length && i <= at + 5; i++) {
    if (!genderBy(toks[i].key, '', w)) continue;
    const run = runAt(toks, i, w);
    return run && run.from <= at ? run : null;
  }
  return null;
}

const OPEN = /^[„“"»«(]+/, CLOSE = /[.,!?;:…“”"»«)]+$/;
/** The stretch of text a run covers, without the marks around it. */
function span(toks: Tok[], r: Run): [number, number] {
  const a = toks[r.from], z = toks[r.to];
  return [a.at + (OPEN.exec(a.s)?.[0].length ?? 0), z.at + z.s.replace(CLOSE, '').length];
}

const cutAt = (s: string, a: number, z: number, g: Gender): Piece[] =>
  [{ s: s.slice(0, a), g: null }, { s: s.slice(a, z), g }, { s: s.slice(z), g: null }].filter((x) => x.s);

/** An answered text cut into what carries the colour and what doesn't. `inSentence` = the sentence an article alone was
 *  written into; `plural` = the question asked for the plural (das Zimmer, die Zimmer). */
export function nounParts(text: string, w: Word | undefined, inSentence = '', plural = false): Piece[] {
  const plain: Piece[] = [{ s: text, g: null }];
  if (!w?.art || !text.trim()) return plain;
  const toks = toksOf(text);
  for (let i = toks.length - 1; i >= 0; i--) {
    const run = runAt(toks, i, w);
    if (!run) continue;
    if (plural && !pluralsOf(w).some((x) => [keyOf(x), `${keyOf(x)}n`].includes(toks[i].key))) return plain;
    return cutAt(text, ...span(toks, run), plural ? 'pl' : run.g);
  }
  if (toks.length === 1 && isDet(toks[0].key) && inSentence) {
    for (const t of toksOf(inSentence)) {
      const g = genderBy(t.key, toks[0].key, w);
      if (g) return [{ s: text, g }];
    }
  }
  return plain;
}

/** The colour of an answered word or phrase; null for everything that is not the noun or its article. */
export function genderOfText(answer: string, w: Word | undefined, inSentence = '', plural = false): Gender | null {
  return nounParts(answer, w, inSentence, plural).find((x) => x.g)?.g ?? null;
}

/** A whole answered line, made of parts: the noun carries its colour and so does its article, on either side of the
 *  blank's edge (「Die [Milch] ist alle.」 · 「[den] neuen Tisch」). `done` marks the parts that were answered. When none of
 *  them holds the noun or its article, nothing is coloured, unless the line as a whole was the answer (`whole`). */
export function colourLine(parts: ReadonlyArray<{ s: string; done: boolean; stop?: boolean }>, w: Word | undefined, plural = false, whole = false): Piece[][] {
  const plain = parts.map((p): Piece[] => [{ s: p.s, g: null }]);
  if (!w?.art) return plain;
  // A part that is no running text (a hint, a loudspeaker) ends a phrase.
  const line = parts.map((p) => (p.stop ? p.s.replace(/[\s\S]/g, '\u0000') : p.s)).join('');
  const toks = toksOf(line);
  let at = 0;
  const ranges = parts.map((p) => ({ ...p, a: at, z: (at += p.s.length) }));
  const inDone = (t: Tok) => ranges.some((p) => p.done && t.at < p.z && t.at + t.s.replace(CLOSE, '').length > p.a);
  let run: Run | null = null;
  for (let i = toks.length - 1; i >= 0 && !run; i--) if (inDone(toks[i])) run = runAt(toks, i, w);
  for (let i = toks.length - 1; i >= 0 && !run; i--) if (inDone(toks[i]) && isDet(toks[i].key)) run = runAfter(toks, i, w);
  for (let i = toks.length - 1; i >= 0 && !run && whole; i--) run = runAt(toks, i, w);
  if (!run) return plain;
  const [a, z] = span(toks, run);
  // Bekannte, bei den Angehörigen: one or many is read from the whole line.
  const many = plural || (likeAdjective(w) && pluralSlot(w, { before: line.slice(0, a), blank: line.slice(a, z), after: line.slice(z) }));
  const g = many ? 'pl' : run.g;
  return ranges.map((p): Piece[] => (p.z <= a || p.a >= z ? [{ s: p.s, g: null }] : cutAt(p.s, Math.max(0, a - p.a), Math.min(p.s.length, z - p.a), g)));
}
