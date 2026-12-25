// 篝火日记 (游戏设计 › 词表导入和 A1 写作, 第二层 B, 2026-11-22): at a bonfire (Lv16+), write two or three sentences
// with 3 words you fought today. There is no right or wrong: the check only points at mistakes a rule is sure of
//   · a given word that isn't in the text,
//   · an article that can't go with a noun from your wordbook in any case (das Tee, ein Tasse),
//   · a subject and a verb of another person that belong together for certain (ich wohnst, du wohnt; core/finite.ts),
//   · a verb in a place it can never have (Heute ich gehe; weil ich habe Hunger).
// Anything it can't judge it leaves alone. Saving the entry gives a little XP once per day.

import { likeAdjective, pluralsOf } from './bothRight';
import { clausesOf, nounOf, ORDER_ZH, orderSlips, personSlips } from './finite';
import { normalize } from './grading';
import type { Word } from './types';
import type { Settings } from './state';
import { wordCue } from './dedef';
import { CONJ, PERSONS } from '../data/verbs';
import { WORDS } from '../data/words';
import { PERFEKT } from '../data/perfekt';
import { pastOf, secondPast, weakEnd, weakPraet } from '../data/past';

/** XP for the first entry of the day, as a share of the XP to the next level. */
export const JOURNAL_XP_SHARE = 0.04;
/** Entries kept in the save (oldest go first). */
export const JOURNAL_KEEP = 60;
export const JOURNAL_WORDS = 3;

export interface JournalEntry {
  day: string;
  words: string[];
  text: string;
}

export interface JournalHint {
  kind: 'missing' | 'article' | 'verb' | 'order' | 'short';
  text: string;
}
/** The hints that say something is wrong (the others ask for more). */
export const isMistake = (h: JournalHint) => h.kind === 'article' || h.kind === 'verb' || h.kind === 'order';

const tokens = (text: string) => text.replace(/[.,!?;:"„“()…/’']/g, ' ').split(/\s+/).filter(Boolean);
const k = (v: string) => normalize(v);

// Articles that can stand before a singular noun of each gender in some case.
const OK_ART: Record<'m' | 'f' | 'n', string[]> = {
  m: ['der', 'den', 'dem', 'des', 'ein', 'einen', 'einem', 'eines', 'kein', 'keinen', 'keinem', 'keines', 'mein', 'meinen', 'meinem', 'meines', 'dein', 'deinen', 'deinem', 'sein', 'seinen', 'seinem', 'unser', 'unseren', 'unserem'],
  f: ['die', 'der', 'eine', 'einer', 'keine', 'keiner', 'meine', 'meiner', 'deine', 'deiner', 'seine', 'seiner', 'unsere', 'unserer'],
  n: ['das', 'dem', 'des', 'ein', 'einem', 'eines', 'kein', 'keinem', 'keines', 'mein', 'meinem', 'meines', 'dein', 'deinem', 'sein', 'seinem', 'unser', 'unserem'],
};
const ALL_ART = new Set(Object.values(OK_ART).flat());
const ART_ZH: Record<'m' | 'f' | 'n', string> = { m: '阳性（der）', f: '阴性（die）', n: '中性（das）' };

/** Does the text use this word (any form we know: plural, conjugated, declined adjective)? */
export function usesWord(text: string, w: Word): boolean {
  return findUse(text, w) !== null;
}

/** Irregular comparison (gut → besser / best-): normalized base → [comparative stem, superlative stem]. */
const COMPARE: Record<string, [string, string]> = {
  gut: ['besser', 'best'], viel: ['mehr', 'meist'], gern: ['lieber', 'liebst'], hoch: ['hoeher', 'hoechst'],
  nah: ['naeher', 'naechst'], nahe: ['naeher', 'naechst'], gross: ['groesser', 'groesst'], wenig: ['weniger', 'wenigst'],
};
/** Umlaut the last a / o / u / au of a normalized stem (alt → aelt, jung → jueng, laut → laeut is never needed but harmless). */
const umlaut = (x: string) => x.replace(/(au|a|o|u)([^aeiou]*)$/, (_, v: string, rest: string) => `${v === 'au' ? 'aeu' : `${v}e`}${rest}`);

/** The stem the endings go on when it is not the word itself: teuer → teur-, dunkel → dunkl-, hoch → hoh-, and leise →
 *  leis-, böse → bös-, letzte → letzt- (1.0.115: leiser, müden, letzten, hohen were not found). */
const shortStem = (bare: string) => (/e$/.test(bare) && bare.length >= 3 ? bare.slice(0, -1) : bare.replace(/e([lr])$/, '$1').replace(/hoch$/, 'hoh'));

/** Comparative / superlative forms of an adjective, with any ending (größer, älteste, teurer, dunkleren, besser). */
function compareForms(bare: string): Array<(t: string) => boolean> {
  const irr = COMPARE[bare];
  const stems = new Set<string>();
  if (irr) stems.add(irr[0]).add(irr[1]);
  const cut = shortStem(bare);
  for (const b of new Set([bare, cut, umlaut(bare), umlaut(cut)])) {
    if (b.length < 2) continue;
    stems.add(`${b}er`);
    stems.add(/[sztd]$|sch$|ss$/.test(b) ? `${b}est` : `${b}st`);
    if (/[aeiouh]$/.test(b)) stems.add(`${b}est`); // am frühesten, am frohesten
  }
  return [...stems].map((st) => (t: string) => t.startsWith(st) && /^(|e|en|em|er|es)$/.test(t.slice(st.length)));
}

/**
 * Which tokens of the text use this word, as the player wrote them; null when it is not used. For a verb whose
 * particle is written apart, the verb form and its particle (rufe … an → ['rufe', 'an']). The AI function gets these
 * tokens as the word's forms, so its own rule check can never miss a form the game accepts (ging, genommen, rufe … an).
 * Nouns: singular, plural, dative plural (Männern), genitive / weak-noun endings (Mannes, Studenten, Namens).
 * Adjectives: any ending, comparative and superlative (größer, älteste, besser). `sich` is never required.
 */
export function findUse(text: string, w: Word): string[] | null {
  const raw = tokens(text);
  // A hyphen is part of the word: E-Mail, S-Bahn, T-Shirt are one token (normalize turns the hyphen into a space).
  const ts = raw.map((x) => k(x).replace(/ /g, ''));
  const at = (...is: number[]) => is.map((i) => raw[i].replace(/[^A-Za-zÄÖÜäöüß-]/g, ''));
  const inf = w.de.replace(/^(der|die|das|sich) /i, '');
  const bare = inf.includes(' ') ? k(inf) : k(inf).replace(/ /g, '');
  const c = CONJ[w.de] ?? CONJ[inf];
  if (c) {
    const hit = usesVerb(ts, inf, c);
    if (hit) return at(...hit);
  }
  if (bare.includes(' ')) {
    // A multi-word entry (wie viel): the words in a row; one that ends in a verb also with that verb inflected.
    const parts = bare.split(' ');
    for (let i = 0; i + parts.length <= ts.length; i++) if (parts.every((x, n) => ts[i + n] === x)) return at(...parts.map((_, n) => i + n));
    return null;
  }
  const one = (ok: (t: string) => boolean) => {
    const i = ts.findIndex(ok);
    return i >= 0 ? at(i) : null;
  };
  const exact = one((t) => t === bare);
  if (exact) return exact;
  for (const pl of pluralsOf(w).map((x) => k(x).replace(/ /g, ''))) {
    const p = one((t) => t === pl || (t === `${pl}n` && !/[ns]$/.test(pl)));
    if (p) return p;
  }
  if (w.art || /^[A-ZÄÖÜ]/.test(w.de)) {
    // Genitive and weak-noun endings: des Mannes, den Studenten, des Namens, dem Kinde; ein Bekannter.
    const end = likeAdjective(w) ? /^[nr]$/ : /^(s|es|n|en|ns|ens|e)$/;
    return one((t) => t.startsWith(bare) && end.test(t.slice(bare.length)) && bare.length >= 3);
  }
  if (w.pos === 'adj' || COMPARE[bare]) {
    // Any case ending (schöne, schönen, teure, dunkle), comparative or superlative; Armee is not a form of arm.
    const cmp = compareForms(bare);
    const cut = shortStem(bare);
    const end = (t: string, st: string) => t.startsWith(st) && /^(e|en|em|er|es)$/.test(t.slice(st.length));
    return one((t) => end(t, bare) || end(t, cut) || cmp.some((f) => f(t)));
  }
  return null;
}

const INSEP = /^(be|ver|er|ent|zer|emp|miss|ge|hinter|ueber|unter|wider)/;
/** A verb in any form a learner writes: present (split or joined: rufe … an, anrufe), imperative, zu-infinitive,
 *  Partizip II and Präteritum (also split: zog … aus). Loose on purpose: it only checks that the word is there. */
function usesVerb(ts: string[], inf: string, c: (typeof CONJ)[string]): number[] | null {
  const word = k(inf);
  const parts = c.forms.er.split(' ');
  const particle = parts.length > 1 ? k(parts.slice(1).join(' ')) : '';
  const base = particle && word.replace(/\s+/g, '').startsWith(particle.replace(/\s+/g, '')) ? word.replace(/\s+/g, '').slice(particle.replace(/\s+/g, '').length) : word;
  const stem = base.replace(/e?n$/, '');
  // Stem forms that stand alone in a main clause (the particle follows later).
  const stems = new Set<string>([base, stem, `${stem}e`]);
  for (const p of PERSONS) for (const f of [c.forms[p], ...(c.alt?.[p] ?? [])]) stems.add(k(f.split(' ')[0]));
  const du = k(c.forms.du.split(' ')[0]);
  // Imperative of e → i verbs (nimm, gib, lies, iss); the others use the stem (zieh, kauf). Not from any du form:
  // werden → wir, wissen → weiß would make unrelated words count. sein / werden: sei / werde are stem forms already.
  if (/e/.test(stem) && /i/.test(du) && base !== 'sein' && base !== 'werden')
    for (const f of [du.replace(/st$/, ''), du.replace(/t$/, '')]) if (f !== du && f.length > 2) stems.add(f);
  // Präteritum and Partizip II: the word list's own forms (1.0.110; bereiten is not reiten, beantragen not tragen), else
  // the regular ones. A second right form counts too (sandte / sendete, gehängt / gehangen).
  const past = pastOf(inf);
  const other = secondPast(inf);
  for (const st of [past?.praet ?? weakPraet(base), other?.praet]) if (st) for (const e of ['', 'st', 'n', 'en', 't', 'est', 'et']) stems.add(k(st) + e);
  const pps = new Set<string>();
  for (const pp of [PERFEKT[inf]?.pp, past?.pp, other?.pp]) if (pp) pps.add(k(pp).replace(/\s+/g, ''));
  if (!past?.pp) {
    pps.add(`ge${stem}${weakEnd(base)}`);
    if (INSEP.test(base) || base.endsWith('ieren')) pps.add(`${stem}${weakEnd(base)}`);
  }
  const glue = particle.replace(/\s+/g, '');
  const joined = (f: string) => (glue ? glue + f : f);
  const singles = new Set<string>([word.replace(/\s+/g, ''), `${glue}zu${base}`]);
  for (const f of stems) singles.add(joined(f));
  for (const f of pps) singles.add(glue && !f.startsWith(glue) ? glue + f : f);
  if (!particle) {
    for (const f of [...stems, ...pps]) singles.add(f);
    const i = ts.findIndex((t) => singles.has(t));
    return i >= 0 ? [i] : null;
  }
  const one = ts.findIndex((t) => singles.has(t));
  if (one >= 0) return [one];
  // Particle written apart: a stem form, then the particle later (ich rufe dich morgen an), or a multi-word verb.
  const pw = particle.split(' ');
  const ppBare = [...pps].map((f) => (f.startsWith(glue) ? f.slice(glue.length) : f));
  for (let i = 0; i < ts.length; i++) {
    if (!stems.has(ts[i]) && !ppBare.includes(ts[i])) continue;
    for (let j = 0; j + pw.length <= ts.length; j++) {
      if (j === i) continue;
      if (pw.every((x, n) => ts[j + n] === x) && (stems.has(ts[i]) ? j > i : true)) return [i, ...pw.map((_, n) => j + n)];
    }
  }
  return null;
}

/** Hints for an entry. Empty = nothing the rules are sure about. */
export function checkJournal(text: string, given: Word[], settings?: Pick<Settings, 'defLang'>): JournalHint[] {
  const out: JournalHint[] = [];
  const sentences = text.split(/[.!?]+/).map((x) => x.trim()).filter((x) => tokens(x).length >= 2);
  if (sentences.length < 2) out.push({ kind: 'short', text: '写两三句（每句以句号结尾）' });
  for (const w of given) if (!usesWord(text, w)) out.push({ kind: 'missing', text: `还没用到${wordCue(w, settings)}` }); // 审查修订: no German here, the word must be recalled (德语释义 1.0.12: a de-tier word as given, by definition + first letter)
  // Article + noun from the wordbook (singular form only; the plural would take die), side by side in one clause.
  for (const { toks } of clausesOf(text))
    for (let i = 0; i + 1 < toks.length; i++) {
      const next = toks[i + 1];
      if (!ALL_ART.has(k(toks[i])) || !/^[A-ZÄÖÜ]/.test(next) || /-$/.test(next)) continue; // Tier- und Pflanzenwelt
      const n = nounOf(next);
      if (!n) continue;
      const gs = [...n.g];
      const samePl = pluralsOf(n.w).some((x) => k(x) === k(n.w.de));
      if (!gs.some((g) => OK_ART[g].includes(k(toks[i]))) && !samePl) out.push({ kind: 'article', text: `${toks[i]} ${next}：${n.w.de} 是${gs.map((g) => ART_ZH[g]).join('或')}，前面不能用 ${toks[i]}` });
    }
  // Subject and verb, and where the verb stands.
  for (const x of personSlips(text)) out.push({ kind: 'verb', text: `${x.bad}：${x.who} 后面是 ${x.right || '另一个形式'}` });
  for (const x of orderSlips(text)) out.push({ kind: 'order', text: `「${x.bad}」语序不对：${ORDER_ZH[x.rule]}` });
  return out;
}

/** The 3 words for today's entry: words answered today, nouns and verbs first, never phrases or numbers. */
export function journalWords(words: Record<string, { lastSeen?: number }>, dayStart: number, pool: Word[] = WORDS): Word[] {
  const today = pool.filter((w) => (words[w.id]?.lastSeen ?? 0) >= dayStart && w.pos !== 'phr' && w.pos !== 'num' && !w.digit && w.family !== 'truhe');
  const rank = (w: Word) => (w.pos === 'n' ? 0 : w.pos === 'v' ? 1 : 2);
  return [...today].sort((a, b) => rank(a) - rank(b) || (words[b.id]?.lastSeen ?? 0) - (words[a.id]?.lastSeen ?? 0)).slice(0, JOURNAL_WORDS);
}
