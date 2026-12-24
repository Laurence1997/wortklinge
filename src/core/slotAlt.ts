// 两种都对 (1.0.111), in a sentence: «Ich habe {einen Laptop}.» is as right with «ein Laptop», «{Die Risiken} sind groß.»
// with «Die Risikos». A noun with a second article or plural (core/bothRight.ts) gives the other fillings of its slot,
// each declined like the one that stands there. What a fill-in, a stance or a finisher asks for, these count as well.
import { WORDS } from '../data/words';
import { articlesOf, bothArticles, bothPlurals, gendersOf, likeAdjective, pluralsOf } from './bothRight';
import { EXAMPLES, parse, pluralSlot, PREPS, type Case } from './cloze';
import { normalize } from './grading';
import type { Word } from './types';

type G = 'm' | 'f' | 'n';
type Kase = Case | 'gen';
interface Slot {
  before: string;
  blank: string;
  after: string;
}
export interface SlotAlt {
  /** What stands in the slot instead (ein Laptop). */
  blank: string;
  /** The noun as this filling uses it: one article, one plural. */
  w: Word;
  /** Gender and case of a singular filling. */
  g?: G;
  c?: Kase;
}

const KASES: Kase[] = ['nom', 'acc', 'dat', 'gen'];
const DEF: Record<Kase, Record<G, string>> = { nom: { m: 'der', f: 'die', n: 'das' }, acc: { m: 'den', f: 'die', n: 'das' }, dat: { m: 'dem', f: 'der', n: 'dem' }, gen: { m: 'des', f: 'der', n: 'des' } };
const DIES: Record<Kase, Record<G, string>> = { nom: { m: 'er', f: 'e', n: 'es' }, acc: { m: 'en', f: 'e', n: 'es' }, dat: { m: 'em', f: 'er', n: 'em' }, gen: { m: 'es', f: 'er', n: 'es' } };
const EIN: Record<Kase, Record<G, string>> = { ...DIES, nom: { m: '', f: 'e', n: '' }, acc: { m: 'en', f: 'e', n: '' } };
/** Adjective endings without an article (guter, gute, gutes …). */
const BARE: Record<Kase, Record<G, string>> = { ...DIES, gen: { m: 'en', f: 'er', n: 'en' } };

type Det = { kind: 'def' | 'dies' | 'ein' | 'none'; stem: string };
function detOf(t: string): Det | null {
  const d = t.toLowerCase();
  if (/^(der|die|das|den|dem|des)$/.test(d)) return { kind: 'def', stem: '' };
  const dies = /^(dies|jen|jed|welch|manch|solch)(er|e|es|en|em)$/.exec(d);
  if (dies) return { kind: 'dies', stem: dies[1] };
  const ein = /^(k?ein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/.exec(d);
  return ein ? { kind: 'ein', stem: ein[1] } : null;
}
const detForm = (d: Det, g: G, c: Kase): string => {
  if (d.kind === 'def') return DEF[c][g];
  if (d.kind === 'dies') return d.stem + DIES[c][g];
  const end = EIN[c][g];
  return (/^eue?r$/.test(d.stem) ? (end ? 'eur' : 'euer') : d.stem) + end;
};
/** The ending of an adjective behind this article (der alte, ein alter, alter). */
const adjEnd = (d: Det, g: G, c: Kase): string => {
  if (d.kind === 'none' || (d.kind === 'ein' && !EIN[c][g])) return BARE[c][g];
  return c === 'nom' || (c === 'acc' && g !== 'm') ? 'e' : 'en';
};

/** The slot's words in another gender or case, or null when they are not article + adjectives + this noun, singular. */
function declined(w: Word, blank: string): ((g: G, c: Kase) => string) | null {
  const toks = blank.trim().split(/\s+/);
  const noun = toks.pop()!;
  const adjNoun = likeAdjective(w);
  const stem = w.de.replace(/e$/, '');
  if (adjNoun ? !noun.startsWith(stem) : ![w.de, `${w.de}s`, `${w.de}es`].includes(noun)) return null;
  const det: Det = (toks.length && detOf(toks[0])) || { kind: 'none', stem: '' };
  const adjs = det.kind === 'none' ? toks : toks.slice(1);
  if (!adjs.every((a) => /^[a-zäöüß]{2,}(e|er|es|en|em)$/i.test(a) && !/^(viele|einige|mehrere|beide|alle|wenige|jede)/i.test(a))) return null;
  if (det.kind === 'none' && !adjs.length) return null; // Joghurt mit Obst: nothing shows a gender
  const upper = /^[A-ZÄÖÜ]/.test(blank.trim());
  return (g, c) => {
    const end = adjEnd(det, g, c);
    const out = [
      ...(det.kind === 'none' ? [] : [detForm(det, g, c)]),
      ...adjs.map((a) => a.replace(/(e|er|es|en|em)$/, '').toLowerCase() + end),
      adjNoun ? stem + end : c === 'gen' && g !== 'f' ? (noun === w.de ? `${w.de}s` : noun) : w.de,
    ].join(' ');
    return upper ? out[0].toUpperCase() + out.slice(1) : out;
  };
}

const COPULA = /^(bin|bist|ist|sind|seid|war|warst|waren|wart|heißt|wird|wurde|bleibt)$/i;
/** Whether a slot that could be the first or the fourth case is the first: it opens the sentence, or stands with sein. */
function isSubject(before: string): boolean {
  const toks = (before.split(/[,.!?:;]/).pop() ?? '').trim().split(/\s+/).filter(Boolean);
  if (!toks.length) return !before.trim() || /[.!?]\s*$/.test(before);
  return !PREPS.has(toks[toks.length - 1].toLowerCase()) && toks.some((t) => COPULA.test(t));
}
/** What follows points back at the noun and shows its gender (einen Lift, aber er ist oft kaputt; der Abgeordnete erklärte,
 *  er werde …): there only the gender that stands in the sentence fits. */
const W = '[A-Za-zÄÖÜäöüß]';
const back = (own: string, rel: string) => new RegExp(`(?<!${W})(${own})(?!${W})|,\\s*(${W}+\\s+)?(${rel})(?!${W})`, 'i');
const BACK: Record<G, RegExp> = { m: back('er|ihn|ihm', 'der|den|dem|dessen'), f: back('sie|ihr', 'die|der|deren'), n: back('es|ihm', 'das|dem|dessen') };
/** For people also seine / ihre: der Kranke … in seinem Bett. */
const HIS = /(^|[^A-Za-zÄÖÜäöüß])sein(e|en|em|er|es)?(?=$|[^A-Za-zÄÖÜäöüß])/;

/** Plurals that say different things (Wörter of a list, Worte of a speech), and measures that stay as they are behind a
 *  number (zehn Euro): in a sentence only the one that stands there is right. */
const ONE_PLURAL = new Set(['Wort', 'Stichwort', 'Ding', 'Druck', 'Bau', 'Block', 'Wasser', 'Euro', 'Dollar', 'Cent', 'Kilo']);
const DAT_PREP = /(^|\s)(mit|von|bei|aus|zu|nach|seit|außer|gegenüber)(\s+(ein\s+paar|[a-zäöüß]+en))*$/i;
const TWO_WAY = /(^|\s)(in|an|auf|unter|über|vor|hinter|neben|zwischen)$/i;
/** Words only a plural has in front of it. */
const MANY = /^(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|viele|wenige|einige|mehrere|beide|alle)[a-z]*\s/i;
const PL_DAT = /^(d|kein|mein|dein|sein|ihr|unser|eur|dies|jen|welch|all|viel|beid|einig)en$/;

/** The other right fillings of a slot; none for a noun with one article and one plural. */
export function slotAlts(w: Word, p: Slot): SlotAlt[] {
  if (!w.art2?.length && !w.pl2?.length) return [];
  const out: SlotAlt[] = [];
  const blank = p.blank.trim();
  const toks = blank.split(/\s+/);
  const noun = toks[toks.length - 1];
  const make = w.art2?.length && !pluralSlot(w, p) ? declined(w, blank) : null; // bei den Angehörigen: many, no gender
  if (make) {
    const all = gendersOf(w);
    const here = all.flatMap((g) => KASES.filter((c) => make(g, c) === blank).map((c) => ({ g, c })));
    const cases = new Set(here.map((x) => x.c));
    if (cases.has('nom') && cases.has('acc')) cases.delete(isSubject(p.before) ? 'acc' : 'nom');
    const at = here.find((x) => cases.has(x.c));
    if (at && !BACK[at.g].test(p.after) && !(likeAdjective(w) && HIS.test(p.after)))
      for (const [i, g] of all.entries()) {
        const other = make(g, at.c);
        if (g !== at.g && other !== blank) out.push({ blank: other, w: { ...w, art: articlesOf(w)[i], art2: undefined }, g, c: at.c });
      }
    if (at) return out;
  }
  const all = ONE_PLURAL.has(w.de) || !w.pl2?.length ? [] : pluralsOf(w);
  if (!all.some((x) => pluralSlot({ ...w, pl: x }, p) || ((noun === x || noun === `${x}n`) && MANY.test(blank)))) return out;
  const det = toks.length > 1 ? toks[0].toLowerCase() : '';
  const own = !all.includes(noun) && all.some((x) => !/[ns]$/.test(x) && noun === `${x}n`); // Geschäftsleuten: the form itself says it
  const dative = own || (det ? PL_DAT.test(det) : DAT_PREP.test(p.before.trim()));
  const either = !dative && !det && TWO_WAY.test(p.before.trim()); // reich an Mineralien: no form shows the case
  for (const x of all) {
    const form = dative && !/[ns]$/.test(x) ? `${x}n` : x;
    if (form !== noun && !(either && !/[ns]$/.test(x))) out.push({ blank: [...toks.slice(0, -1), form].join(' '), w: { ...w, pl: x, pl2: undefined } });
  }
  return out;
}

const flat = (x: string) => x.replace(/\s+/g, ' ').trim();
/** The slot of one of the noun's example sentences, by the whole sentence. */
export function slotIn(w: Word, full: string | undefined): Slot | null {
  if (!full) return null;
  const want = flat(full);
  return (EXAMPLES[w.id] ?? []).map(parse).find((p) => !!p && flat(p.before + p.blank + p.after) === want) ?? null;
}

/** The noun as an answer used it (das Laptop, den Vorsitzenden): its colour follows what was written, not the article we
 *  show first. `full` = the whole sentence when one of its gaps was asked. */
export function asUsed(w: Word, typed: string, full?: string): Word {
  if (!w.art2?.length || likeAdjective(w)) return w; // der / die Bekannte: the form itself shows it
  const got = normalize(typed);
  const p = slotIn(w, full);
  if (p) return slotAlts(w, p).find((x) => x.g && normalize(x.blank) === got)?.w ?? w;
  const art = articlesOf(w).find((a) => normalize(`${a} ${w.de}`) === got);
  return art ? { ...w, art, art2: undefined } : w;
}

// ---- any sentence --------------------------------------------------------------------------------------------------

/** im Safe = in dem Safe. */
const SHORT: Record<string, string> = { im: 'in dem', ins: 'in das', am: 'an dem', ans: 'an das', zum: 'zu dem', zur: 'zu der', beim: 'bei dem', vom: 'von dem', aufs: 'auf das', ums: 'um das', fürs: 'für das', fuers: 'fuer das', übers: 'über das', uebers: 'ueber das', durchs: 'durch das' };
/** im → in dem, zur → zu der … in a whole sentence. */
export const long = (text: string) => text.replace(/[A-Za-zÄÖÜäöüß]+/g, (x) => (SHORT[x.toLowerCase()] ? (/^[A-Z]/.test(x) ? SHORT[x.toLowerCase()].replace(/^./, (c) => c.toUpperCase()) : SHORT[x.toLowerCase()]) : x));
const same = (x: string) => long(normalize(x));

let nouns: Map<string, Word[]> | null = null;
/** Every form of the nouns with two articles or two plurals. */
function bothNouns(): Map<string, Word[]> {
  if (nouns) return nouns;
  nouns = new Map();
  for (const w of WORDS) {
    if (!w.art2 && !w.pl2) continue;
    const stem = w.de.replace(/e$/, '');
    const forms = [w.de, `${w.de}s`, `${w.de}es`, ...pluralsOf(w).flatMap((x) => [x, `${x}n`]), ...(likeAdjective(w) ? ['er', 'en', 'em', 'es'].map((e) => stem + e) : [])];
    for (const f of new Set(forms)) nouns.set(f, [...(nouns.get(f) ?? []), w]);
  }
  return nouns;
}

/** Is `typed` the sentence `full` with a noun's other article or plural (Das Laptop ist neu. for Der Laptop ist neu.)?
 *  Then the line that says so, else null. */
export function otherWording(full: string, typed: string): string | null {
  const want = same(typed);
  const text = long(full);
  for (const m of text.matchAll(/[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+/g))
    for (const w of bothNouns().get(m[0]) ?? []) {
      // The article and the adjectives in front of it.
      const lead = /(?:(?:^|(?<=\s))[„"(]?[A-Za-zÄÖÜäöüß]+\s+)?$/;
      let from = m.index!;
      for (let k = 0; k < 4; k++) {
        const prev = lead.exec(text.slice(0, from))?.[0].trim() ?? '';
        if (!prev || !(detOf(prev) || /^[a-zäöüß]+(e|er|es|en|em)$/.test(prev))) break;
        from = text.slice(0, from).lastIndexOf(prev);
        if (detOf(prev)) break;
      }
      const p = { before: text.slice(0, from), blank: text.slice(from, m.index! + m[0].length), after: text.slice(m.index! + m[0].length) };
      for (const a of slotAlts(w, p)) if (same(p.before + a.blank + p.after) === want) return a.g ? bothArticles(w) : bothPlurals(w);
    }
  return null;
}
