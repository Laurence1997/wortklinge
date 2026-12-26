// Rule-based grading. No AI: every verdict is reproducible and explainable.

import { anyEnding, articlesOf, bothArticles, gendersOf, pluralsOf } from './bothRight';
import type { Word } from './types';

/** Lowercase, umlauts → ae/oe/ue/ss, drop punctuation, collapse spaces. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[’'`´]/g, '')
    .replace(/[.,!?;:…"„“()]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same as the expected text apart from punctuation and surrounding spaces. */
function stripPunct(s: string): string {
  return s
    .replace(/[’'`´]/g, '')
    .replace(/[.,!?;:…"„“()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UMLAUT_PAIRS: Array<[string, string]> = [
  ['ä', 'ae'],
  ['ö', 'oe'],
  ['ü', 'ue'],
  ['ß', 'ss'],
];
const foldUmlauts = (x: string) => x.replace(/ä/g, 'ae').replace(/Ä/g, 'Ae').replace(/ö/g, 'oe').replace(/Ö/g, 'Oe').replace(/ü/g, 'ue').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
const count = (x: string, ch: string) => x.toLowerCase().split(ch).length - 1;

/**
 * 大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5, Lucas 2026-12-10 按推荐): what to fix in an answer
 * that already counts (`raw` and `exp` are equal after normalize). 「名词要大写：Galerie」「句首要大写：Mein」
 * 「要小写：den」「ä 不要写成 ae：Mädchen」; anything else that differs (a hyphen, a space) is 「正确拼法」.
 * `sentenceStart`: the answer opens the sentence. `firstFree`: a word typed on its own may start with a capital.
 */
export function spellingNotes(raw: string, exp: string, opts: { sentenceStart?: boolean; firstFree?: boolean } = {}): string[] {
  const r = stripPunct(raw);
  const e = stripPunct(exp);
  if (r === e) return [];
  const rt = r.split(' ');
  const et = e.split(' ');
  if (rt.length !== et.length) return [`正确拼法：${exp.replace(/…/g, '').replace(/\s+/g, ' ').trim()}`];
  const out: string[] = [];
  const big: string[] = [];
  const small: string[] = [];
  const uml = new Set<string>();
  let start = false;
  let other = false;
  et.forEach((x, i) => {
    const y = rt[i];
    if (x === y) return;
    for (const [ch] of UMLAUT_PAIRS) if (count(x, ch) > count(y, ch)) uml.add(ch);
    const fx = foldUmlauts(x);
    const fy = foldUmlauts(y);
    if (fx === fy) return;
    if (fx.toLowerCase() !== fy.toLowerCase() || fx.slice(1) !== fy.slice(1)) {
      other = true;
      return;
    }
    const up = fx[0] !== fx[0].toLowerCase();
    if (up && i === 0 && opts.sentenceStart) start = true;
    else if (up) big.push(x);
    else if (!(i === 0 && opts.firstFree)) small.push(x);
  });
  if (start) out.push(`句首要大写：${et[0]}`);
  if (big.length) out.push(big.every((x) => /^(Sie|Ihnen|Ihr\w*)$/.test(x)) ? `敬称要大写：${big.join('、')}` : `名词要大写：${big.join('、')}`);
  if (small.length) out.push(`要小写：${small.join('、')}`);
  if (uml.size) out.push(`${[...uml].map((ch) => `${ch} 不要写成 ${UMLAUT_PAIRS.find((p) => p[0] === ch)![1]}`).join('，')}：${e}`);
  if (other && !out.length) out.push(`正确拼法：${e}`);
  return out;
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Equal after normalizing; spaces inside the word don't matter ("E-Mail" = "email"). */
function sameText(a: string, b: string, articleFirst: boolean): boolean {
  if (a === b) return true;
  if (!articleFirst) return a.replace(/ /g, '') === b.replace(/ /g, '');
  const [a0, ...ar] = a.split(' ');
  const [b0, ...br] = b.split(' ');
  return a0 === b0 && ar.join('') === br.join('');
}

export interface Verdict {
  ok: boolean;
  /** Shown under the answer: the correct form, umlaut / capital-letter notes, or why it is wrong. */
  notes: string[];
  /** The fully correct form to display. */
  correct: string;
}

export const ARTICLES = ['der', 'die', 'das'];

/**
 * Grade a typed word. For nouns pass `withArticle` to require "der Tee".
 * ae/oe/ue/ss are accepted as correct, but the proper spelling is shown.
 */
/** A reflexive verb's display form: "sich gewöhnen", "(sich) fühlen", "sich scheiden lassen". */
export function reflForm(w: Word): string {
  return w.refl ? w.refl.split('|')[0].replace('~', w.de) : w.de;
}

/** Normalized input without the reflexive's sich (and the «lassen» of «sich scheiden lassen»): both count. */
export function stripRefl(nIn: string, w: Word): string {
  if (!w.refl) return nIn;
  let t = nIn.replace(/^sich /, '');
  if (/ lassen$/.test(w.refl.split('|')[0]) && !/ lassen$/.test(normalize(w.de))) t = t.replace(/ lassen$/, '');
  return t;
}

export function gradeTyped(input: string, w: Word, withArticle: boolean): Verdict {
  // 反身动词 (Lucas 2026-11-27): shown and corrected as «sich gewöhnen», but typing it with or without sich is right.
  const expected = withArticle && w.art ? `${w.art} ${w.de}` : w.refl ? reflForm(w) : w.de;
  const nIn = w.refl ? stripRefl(normalize(input), w) : normalize(input);
  const nExp = normalize(withArticle && w.art ? expected : w.de);
  const notes: string[] = [];
  if (!nIn) return { ok: false, notes: ['没有作答'], correct: expected };
  if (w.refl && sameText(nIn, nExp, false)) {
    const typedSich = /^sich\b/i.test(input.trim());
    const raw = stripPunct(input).replace(/^sich /i, '').replace(/ lassen$/i, '');
    if (raw.toLowerCase() !== w.de.toLowerCase()) notes.push(`正确拼法：${expected}`);
    else if (!typedSich && !w.refl.startsWith('(')) notes.push(`完整说法：${expected}`);
    return { ok: true, notes, correct: expected };
  }

  if (sameText(nIn, nExp, withArticle && !!w.art)) {
    // 大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5): a word on its own may start with a capital.
    notes.push(...spellingNotes(input, expected, { firstFree: true }));
    return { ok: true, notes, correct: expected };
  }
  // 两种都对 (1.0.111): das Laptop is as right as der Laptop, letzter as letzte.
  if (withArticle && w.art2?.some((a) => sameText(nIn, normalize(`${a} ${w.de}`), true))) {
    const typed = `${nIn.split(' ')[0]} ${w.de}`;
    return { ok: true, notes: [bothArticles(w), ...spellingNotes(input, typed, { firstFree: true })], correct: expected };
  }
  if (anyEnding(nIn, w, normalize)) return { ok: true, notes: [`词典里写 ${w.de}，词尾跟着后面的名词变`], correct: expected };

  // Diagnose the common mistakes so the player knows what to fix.
  if (withArticle && w.art) {
    const parts = nIn.split(' ');
    const first = parts[0];
    const restIn = parts.slice(1).join(' ');
    const nDe = normalize(w.de);
    if (nIn === nDe) notes.push(`要带冠词：${expected}`);
    else if (ARTICLES.includes(first) && !articlesOf(w).includes(first as 'der') && restIn === nDe)
      notes.push(`冠词错了：是 ${articlesOf(w).join(' / ')}，不是 ${first}`);
    else if (articlesOf(w).includes(first as 'der') && levenshtein(restIn, nDe) === 1)
      notes.push('冠词对了，拼写差一个字母');
  } else if (levenshtein(nIn, nExp) === 1) {
    notes.push('差一个字母');
  }
  notes.push(`正确答案：${expected}`);
  return { ok: false, notes, correct: expected };
}

export interface SentenceVerdict extends Verdict {
  word?: Word;
}

const INDEF: Record<'m' | 'f' | 'n', string> = { m: 'einen', f: 'eine', n: 'ein' };

/**
 * "Ich möchte einen Tee." — fixed pattern + any learned noun in the accusative.
 * `known` are the nouns the player is allowed to use (met at least once, usable with möchte).
 */
export function gradeMoechte(input: string, known: Word[]): SentenceVerdict {
  const n = normalize(input)
    .split(' ')
    .filter((t) => t !== 'bitte' && t !== 'gern' && t !== 'gerne')
    .join(' ')
    // The input starts pre-filled with "Ich möchte"; forgive typing it again.
    .replace(/^(ich (moechte|mochte) )+/, (m) => m.split(' ').slice(0, 2).join(' ') + ' ');
  const m = /^ich (moechte|mochte|moechten) (einen|eine|ein|einem|einer|eines|den|die|das|der) (.+)$/.exec(n);
  if (!m) {
    if (/^ich moechte (.+)$/.exec(n)) {
      return { ok: false, notes: ['少了冠词：Ich möchte einen / eine / ein …'], correct: 'Ich möchte einen Tee.' };
    }
    return { ok: false, notes: ['句型是：Ich möchte + einen / eine / ein + 名词'], correct: 'Ich möchte einen Tee.' };
  }
  const [, verb, art, nounIn] = m;
  const noun = known.find((w) => normalize(w.de) === nounIn);
  if (!noun) {
    const any = nounIn.split(' ')[0];
    return {
      ok: false,
      notes: [`「${any}」还不是你叫得出的言灵：只能用见过的名词`],
      correct: 'Ich möchte einen Tee.',
    };
  }
  // Either article will do for der / das Joghurt (einen / ein); the answer shown keeps the one the player used.
  const [g0, ...more] = gendersOf(noun);
  const g = more.find((x) => INDEF[x] === art) ?? g0 ?? 'n';
  const want = INDEF[g];
  const correct = `Ich möchte ${want} ${noun.de}.`;
  const notes: string[] = [];
  if (verb === 'mochte') {
    notes.push('möchte 要写 ö（或 oe）：mochte 是另一个词');
    return { ok: false, notes, correct, word: noun };
  }
  if (verb === 'moechten') {
    notes.push('ich 后面是 möchte，不是 möchten');
    return { ok: false, notes, correct, word: noun };
  }
  if (art !== want) {
    if (g === 'm' && art === 'ein') notes.push(`${noun.art} ${noun.de} 是阳性，第四格要说 einen ${noun.de}`);
    else if (['den', 'die', 'das', 'der'].includes(art)) notes.push(`想要「一个」要用不定冠词：${want} ${noun.de}`);
    else notes.push(`${noun.art} ${noun.de} → ${want} ${noun.de}`);
    return { ok: false, notes, correct, word: noun };
  }
  const raw = stripPunct(input);
  if (!raw.includes(noun.de)) notes.push(`正确拼法：${correct}`);
  return { ok: true, notes, correct, word: noun };
}

const NUM_WORDS = ['zwei', 'drei', 'vier', 'fuenf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwoelf'];
const NUM_DE = ['zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];

/** Drinks and ices are ordered in the singular behind a number (zwei Bier, drei Kaffee). */
export const ORDERED = /(bier|kaffee|tee|wasser|cola|saft|wein|milch|espresso|cappuccino|limo|limonade|schorle|eis|kakao|schnaps|sekt|whisky|wodka)$/i;

/**
 * Region 2 sentence: "Ich nehme zwei Äpfel." (number + plural) or "Ich nehme einen Apfel."
 * A plural sentence counts as fresh (no repeat penalty for the noun).
 */
export function gradeNehme(input: string, known: Word[]): SentenceVerdict & { plural?: boolean } {
  const n = normalize(input)
    .split(' ')
    .filter((t) => t !== 'bitte' && t !== 'gern' && t !== 'gerne')
    .join(' ')
    .replace(/^(ich nehme )+/, 'ich nehme ');
  const example = 'Ich nehme zwei Äpfel.';
  const m = /^ich (nehme|nehmen|nimmt|nimm) (\S+) (.+)$/.exec(n);
  if (!m) return { ok: false, notes: ['句型是：Ich nehme + 数字 + 复数（zwei Äpfel），或 Ich nehme + einen / eine / ein + 名词'], correct: example };
  const [, verb, first, nounIn] = m;
  if (verb !== 'nehme') return { ok: false, notes: [`ich 后面是 nehme（ich nehme, du nimmst, er nimmt）`], correct: example };
  const numIdx = NUM_WORDS.indexOf(first);
  if (numIdx >= 0) {
    const pl = known.find((w) => pluralsOf(w).some((x) => normalize(x) === nounIn));
    const sg = known.find((w) => normalize(w.de) === nounIn);
    if (pl) {
      const typed = pluralsOf(pl).find((x) => normalize(x) === nounIn)!;
      const correct = `Ich nehme ${NUM_DE[numIdx]} ${typed}.`;
      const raw = stripPunct(input);
      return { ok: true, notes: raw.includes(typed) ? [] : [`正确拼法：${correct}`], correct, word: pl, plural: true };
    }
    if (sg) {
      const hasPl = sg.pl && sg.pl !== '-';
      const correct = hasPl ? `Ich nehme ${NUM_DE[numIdx]} ${sg.pl}.` : `Ich nehme ${INDEF[sg.art === 'der' ? 'm' : sg.art === 'die' ? 'f' : 'n']} ${sg.de}.`;
      if (sg.pl === sg.de) return { ok: true, notes: [], correct, word: sg, plural: true }; // der Kuchen → zwei Kuchen
      // Ordering, one says zwei Bier, zwei Kaffee, drei Eis (Duden); zwei Biere counts as well.
      if (ORDERED.test(sg.de)) return { ok: true, notes: hasPl ? [`点单这样说就对。复数 ${sg.pl} 也行，多指几种不同的`] : [], correct: `Ich nehme ${NUM_DE[numIdx]} ${sg.de}.`, word: sg, plural: true };
      return { ok: false, notes: [hasPl ? `数字后面要用复数：${sg.de} → ${sg.pl}` : `${sg.de} 不可数，没有复数：说 ${correct.replace('Ich nehme ', '').replace('.', '')}`], correct, word: sg };
    }
    return { ok: false, notes: [`「${nounIn.split(' ')[0]}」还不是你叫得出的言灵：只能用见过的名词`], correct: example };
  }
  // Singular with an indefinite article: same rules as Ich möchte.
  const v = gradeMoechte(`Ich möchte ${first} ${nounIn}`, known);
  return { ...v, correct: v.correct.replace('Ich möchte', 'Ich nehme'), notes: v.notes.map((x) => x.replace(/Ich möchte/g, 'Ich nehme')) };
}

/** Free-form check for boss answers: any of the regexes on the normalized text. */
export function matchesAny(input: string, patterns: RegExp[]): boolean {
  const n = normalize(input);
  return patterns.some((p) => p.test(n));
}
