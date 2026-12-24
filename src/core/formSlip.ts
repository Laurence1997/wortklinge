// 语境复习的三档判分 (游戏设计 七「语境复习的判分分三档」, 手机复习页教学评估, Lucas 2026-12-10 按推荐 1): a wrong
// answer to a review cloze that still holds the right word, with only its form off (case, article ending, an
// article missing or too many, a possessive, an adjective ending, singular / plural, person, tense, an irregular
// verb made regular, a slip of a letter or two) is a 「勉强通过」 (shaky): reviewed sooner, never a relapse, and the
// feedback says what was off. A gender that cannot be the noun's, a separable prefix missing or wrong, or another
// word is still a miss: gender and prefix belong to the word itself.

import { pluralsOf, variantsOf } from './bothRight';
import { caseOf, clozeWhy } from './cloze';
import { slotAlts } from './slotAlt';
import { normalize } from './grading';
import { sepParts } from './gram/a1';
import { praetForms, strongOf } from './gram/praet';
import type { Word } from './types';
import { CONJ, PERSONS, PERSON_LABEL, type Person } from '../data/verbs';
import { pastOf } from '../data/past';
import { PERFEKT } from '../data/perfekt';
import { WORDS, genderOf } from '../data/words';

export interface Slip {
  /** What was off, read after 「差一点 · 词对了，」: 「格不对」「动词没变位」… */
  what: string;
  /** Why, one or two lines. */
  lines: string[];
  /** The 语法书 entry that explains it (an id of src/data/rulesBookDefs.ts). */
  book?: string;
}

/** The parts of a review question this needs (structurally a Question of combat.ts). */
export interface SlipQ {
  type: string;
  pat?: boolean;
  answer?: string;
  focus?: string;
}

const REFL = new Set(['mich', 'dich', 'sich', 'uns', 'euch', 'mir', 'dir']);

/** Normalized tokens, one per written word (E-Mail stays one token), reflexive pronouns dropped when asked. */
function toks(s: string, dropRefl = false): Array<{ raw: string; n: string }> {
  return s
    .replace(/…/g, ' ')
    .trim()
    .split(/\s+/)
    .map((raw) => ({ raw: raw.replace(/[.,!?;:"„“()]/g, ''), n: normalize(raw).replace(/ /g, '') }))
    .filter((t) => t.n && !(dropRefl && REFL.has(t.n)));
}

/** A slip of one letter (5–7 letters) or two (8+) still names the word; shorter words get none. */
function tolerance(word: string): number {
  return word.length >= 8 ? 2 : word.length >= 5 ? 1 : 0;
}

/** Edit distance where two letters swapped count as one slip (Galerei for Galerie). */
function slipDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** A near miss of `want` that is no other real word. */
function spellSlip(got: string, want: string): boolean {
  const t = tolerance(want);
  return !!t && slipDistance(got, want) <= t && !realWords().has(got);
}

let REAL: Set<string> | null = null;
let VERBS: Set<string> | null = null;
/** Every word's normalized form (and plural): a near miss that is another real word is not a spelling slip. */
function realWords(): Set<string> {
  if (!REAL) {
    REAL = new Set();
    for (const w of WORDS) {
      REAL.add(normalize(w.de.replace(/^(der|die|das|sich) /i, '')).replace(/ /g, ''));
      for (const pl of pluralsOf(w)) REAL.add(normalize(pl).replace(/ /g, ''));
    }
  }
  return REAL;
}

// ---- separable verbs --------------------------------------------------------------------------------------------

/** Separable prefixes, longest first (zurück before zu, vorbei before vor). */
const PARTICLES = [
  'zusammen', 'gegenüber', 'entgegen', 'herunter', 'hinunter', 'spazieren', 'zurück', 'vorbei', 'heraus', 'herein', 'herauf', 'hinaus', 'hinein', 'hinauf',
  'weiter', 'wieder', 'bereit', 'kennen', 'nieder', 'herum', 'voran', 'dabei', 'statt', 'durch', 'unter', 'dazu', 'teil', 'fest', 'fort', 'frei', 'hoch',
  'über', 'nach', 'weg', 'her', 'hin', 'los', 'mit', 'vor', 'dar', 'auf', 'aus', 'bei', 'ein', 'zu', 'ab', 'an', 'um',
];

function isVerb(inf: string): boolean {
  if (!VERBS) VERBS = new Set(WORDS.filter((w) => w.pos === 'v').map((w) => w.de.replace(/^sich /, '')));
  return inf.length >= 3 && (!!CONJ[inf] || VERBS.has(inf) || !!strongOf(inf));
}

/** The separable prefix of a verb (einziehen → ein), or null: from the conjugation table (ziehe ein), else a known
 *  prefix whose rest is a verb of its own (zurückschicken → zurück + schicken; beißen is no bei + ßen). */
export function sepParticle(w: Word): string | null {
  if (w.pos !== 'v') return null;
  const inf = w.de.replace(/^sich /, '');
  if (inf.includes(' ')) return null;
  const sp = sepParts(inf);
  if (sp) return sp.particle;
  if (CONJ[inf]) return null;
  return PARTICLES.find((p) => inf.startsWith(p) && isVerb(inf.slice(p.length))) ?? null;
}

// ---- determiners ------------------------------------------------------------------------------------------------

/** Which genders (and plural) an article form can stand on, in some case. */
export const DET_GENDERS: Record<string, Array<'m' | 'f' | 'n' | 'pl'>> = {
  der: ['m', 'f', 'pl'], die: ['f', 'pl'], das: ['n'], den: ['m', 'pl'], dem: ['m', 'n'], des: ['m', 'n'],
  ein: ['m', 'n'], eine: ['f', 'pl'], einen: ['m', 'pl'], einem: ['m', 'n'], einer: ['f', 'pl'], eines: ['m', 'n'],
};

/** The article a normalized determiner declines like (meinen → einen, keiner → einer, dieses → des, die → die),
 *  or null when the token is no determiner. */
export function detBase(t: string): string | null {
  if (/^d(er|ie|as|en|em|es)$/.test(t)) return t;
  let m = /^((?:k|m|d|s)?ein|ihr|unser|eu(?:e)?r)(e|en|em|er|es)?$/.exec(t);
  if (m) return `ein${m[2] ?? ''}`;
  m = /^(dies|jen|jed|welch|manch|solch|all)(e|en|em|er|es)$/.exec(t);
  if (m) return ({ e: 'die', en: 'den', em: 'dem', er: 'der', es: 'des' } as const)[m[2] as 'e'];
  return null;
}

/** Which kind of determiner a normalized token is: der-words, ein, kein, a possessive (by owner), dieser-words. */
function detFamily(t: string): string {
  if (/^d(er|ie|as|en|em|es)$/.test(t)) return 'def';
  if (/^ein(e|en|em|er|es)?$/.test(t)) return 'indef';
  if (/^kein/.test(t)) return 'kein';
  const p = /^((?:m|d|s)ein|ihr|unser|eu(?:e)?r)(e|en|em|er|es)?$/.exec(t);
  if (p) return `poss:${p[1].startsWith('eu') ? 'euer' : p[1]}`;
  return `dies:${t.replace(/(e|en|em|er|es)$/, '')}`;
}

/** im = in dem …: a preposition the article has merged into, read just before the blank. */
export const CONTRACTED: Record<string, string> = {
  im: 'in dem', am: 'an dem', ins: 'in das', ans: 'an das', zum: 'zu dem', zur: 'zu der', vom: 'von dem', beim: 'bei dem',
  aufs: 'auf das', fürs: 'für das', ums: 'um das', durchs: 'durch das', übers: 'über das', unterm: 'unter dem', vorm: 'vor dem', hinterm: 'hinter dem',
};

/** The merged preposition right before the (first) blank of a shown sentence (Die Fotos finden Sie im ___ → im). */
export function contractionBefore(shown: string): string | null {
  const i = shown.indexOf('___');
  if (i < 0) return null;
  const prev = shown.slice(0, i).trim().split(/\s+/).pop()?.toLowerCase() ?? '';
  return CONTRACTED[prev] ? prev : null;
}

// ---- entry ------------------------------------------------------------------------------------------------------

/** A wrong review cloze answer that still has the right word, or null (a real miss, or nothing to say). Only for
 *  sentence clozes of nouns, verbs and adjectives; 句型 and 看中文写 questions stay right / wrong. */
export function formSlip(q: SlipQ, input: string, w: Word | undefined): Slip | null {
  if (!w || q.type !== 'cloze' || q.pat || !q.answer || !input.trim()) return null;
  if (normalize(input).replace(/ /g, '') === normalize(q.answer).replace(/ /g, '')) return null;
  if (w.pos === 'v') {
    const r = verbSlip(w, q.answer, input);
    if (r?.book) r.book = contextBook(q.focus ?? '', q.answer) ?? r.book;
    return r;
  }
  if (w.pos === 'adj') return adjSlip(w, q.answer, input, q.focus ?? '');
  if (w.art) return nounSlip(w, q.answer, input, q.focus ?? '');
  return null;
}

// ---- 三角度体检 9 (12-10): the 语法书 entry by the sentence, not only by the form ----------------------------------
// «Darf ich mich ___ ?» → vorstellen is there because of the modal, not the present tense.

const MODAL_FORMS = new Set('kann kannst können könnt konnte konntest konnten könnte könntest könnten muss musst müssen müsst musste musstest mussten müsste will willst wollen wollt wollte wolltest wollten soll sollst sollen sollt sollte solltest sollten darf darfst dürfen dürft durfte durften dürfte mag magst mögen möchte möchtest möchten möchtet'.split(' '));
const WERDEN_FORMS = new Set('werde wirst wird werden werdet wurde wurdest wurden würde würdest würden würdet'.split(' '));
const AUX_FORMS = new Set('habe hast hat haben habt bin bist ist sind seid hatte hattest hatten war warst waren'.split(' '));

const SEP_PRE = '(?:ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|vor|weg|zurück|zusammen)';
/** A participle that shows it (gemacht, vorgestellt, studiert); besucht / verstanden stay unknown. */
const looksPP = (a: string): boolean => new RegExp(`^${SEP_PRE}?ge[a-zäöüß]{2,}(t|en)$`, 'i').test(a) || /iert$/i.test(a);
const looksZuInf = (a: string): boolean => new RegExp(`^${SEP_PRE}zu[a-zäöüß]{2,}en$`, 'i').test(a);

/** The 语法书 entry the sentence around a verb blank points to, or null to keep the one from the form. */
export function contextBook(focus: string, answer: string): string | null {
  const [before = '', after = ''] = focus.split('___');
  const words = (x: string) => x.toLowerCase().replace(/[.,;:!?"„“«»()]/g, ' ').split(/\s+/).filter(Boolean);
  const b = words(before);
  const ans = answer.trim().split(/\s+/);
  const last = ans[ans.length - 1];
  if (b[b.length - 1] === 'zu' || looksZuInf(last)) return 'zuInf';
  const around = [...b, ...words(after)];
  const pp = looksPP(last);
  const inf = !pp && /[^e]en$|ern$|eln$|[aeiouäöü]hen$|sein$|tun$/i.test(last);
  if (pp && around.some((x) => WERDEN_FORMS.has(x) && !x.startsWith('w\u00fcrd'))) return 'passive';
  if (inf && around.some((x) => x.startsWith('w\u00fcrd'))) return 'k2';
  if (inf && around.some((x) => WERDEN_FORMS.has(x))) return 'future';
  if (inf && around.some((x) => MODAL_FORMS.has(x))) return 'modal';
  if (pp && around.some((x) => AUX_FORMS.has(x))) return 'perfekt';
  return null;
}

// ---- nouns ------------------------------------------------------------------------------------------------------

const NUMBER = /^(\d+([.,]\d+)?|zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf|zwanzig|dreissig|hundert|tausend|beide[n]?)$/;

function nounSlip(w: Word, answer: string, input: string, shown: string): Slip | null {
  const own = nounSlip1(w, answer, input, shown);
  if (own || (!w.art2 && !w.pl2)) return own;
  // 两种都对 (1.0.111): dem Laptop where den Laptop or das Laptop stands is a case slip on either article.
  const [before = '', after = ''] = shown.split('\n')[0].split('___');
  for (const a of slotAlts(w, { before, blank: answer, after })) {
    const s = nounSlip1(a.w, a.blank, input, shown);
    if (s) return s;
  }
  return null;
}

function nounSlip1(w: Word, answer: string, input: string, shown: string): Slip | null {
  const sg = normalize(w.de).replace(/ /g, '');
  const pl = w.pl ? normalize(w.pl).replace(/ /g, '') : '';
  const a = toks(answer);
  const x = toks(input);
  if (!a.length || !x.length) return null;
  const aNoun = a[a.length - 1];
  const xNoun = x[x.length - 1];
  const forms = new Set([sg, `${sg}n`, `${sg}en`, `${sg}s`, `${sg}es`, aNoun.n]);
  if (pl) forms.add(pl).add(`${pl}n`);
  let spell = false;
  if (!forms.has(xNoun.n)) {
    if (!spellSlip(xNoun.n, aNoun.n)) return null;
    spell = true;
  }
  const plForm = (n: string) => !!pl && (n === pl || n === `${pl}n`);
  // den Kunden is singular (n 变化) or plural: say nothing about the number then.
  const nAmb = (n: string) => plForm(n) && (n === `${sg}n` || n === `${sg}en`);
  const aPre = a.slice(0, -1);
  const xPre = x.slice(0, -1);
  const aDet = aPre.length && detBase(aPre[0].n) ? aPre[0] : null;
  const xDet = xPre.length && detBase(xPre[0].n) ? xPre[0] : null;
  const g = genderOf(w);
  const fits = (d: { n: string } | null, gg: string | null) => !d || !gg || !!DET_GENDERS[detBase(d.n)!]?.includes(gg as 'm');
  // Plural when the form says so (Stühle); for a plural like the singular (Schlüssel), when a plural article
  // stands on it (meine Schlüssel, die Fenster) that cannot be the noun's own gender.
  const plDet = (d: { n: string } | null) => !!d && ['die', 'den', 'eine', 'einen'].includes(detBase(d.n)!) && detFamily(d.n) !== 'indef';
  const isPlural = (n: string, d: { n: string } | null): boolean | null => {
    if (!pl || nAmb(n)) return null;
    if (pl !== sg) return plForm(n);
    return plForm(n) && !fits(d, g) && plDet(d) ? true : plForm(n) && !d ? null : false;
  };
  const aPlural = isPlural(aNoun.n, aDet);
  const xPlural = spell ? aPlural : isPlural(xNoun.n, xDet);
  // A gender that cannot be this noun's (dem Galerie, das Tisch): the word itself is not known. A miss.
  if (xDet && g && !fits(xDet, xPlural ? 'pl' : g) && !(xPlural !== false && fits(xDet, 'pl') && plForm(xNoun.n))) return null;

  const lines: string[] = [];
  let what = '';
  let book: string | undefined;
  const full = answer.trim();
  const gx = xPlural ? 'pl' : g;
  // The case rule (first line of clozeWhy) when the input's article also shows another case.
  const caseRule = (): string[] => {
    if (!aDet || !xDet || !g) return [];
    const ca = caseOf(aPlural ? 'pl' : g, detBase(aDet.n));
    const cx = caseOf(gx, detBase(xDet.n));
    return ca && cx && ca !== cx ? clozeWhy(answer, w, input, shown).slice(0, 1) : [];
  };
  if (aPlural !== null && xPlural !== null && aPlural !== xPlural) {
    what = aPlural ? '要用复数' : '要用单数';
    lines.push(`这里是${aPlural ? '复数' : '单数'}：${full}。`);
    book = 'plural';
  } else if (aDet && !xDet) {
    what = '冠词漏了';
    lines.push(`这里要带冠词：${full}。冠词也是这个词的一部分，跟着格变。`);
    book = 'articleUse';
  } else if (!aDet && xDet) {
    const prep = contractionBefore(shown);
    what = '这里不用冠词';
    lines.push(prep ? `${prep} = ${CONTRACTED[prep]}，冠词已经并进 ${prep} 里了，空里只写 ${full}。` : `这里名词前面不用冠词，只写 ${full}。`);
    book = 'articleUse';
  } else if (aDet && xDet && aDet.n !== xDet.n) {
    const fa = detFamily(aDet.n);
    const fx = detFamily(xDet.n);
    if (fa === fx) {
      what = '格不对';
      const why = clozeWhy(answer, w, input, shown).filter((l) => !l.startsWith('冠词和格都对'));
      lines.push(...(why.length ? why : [`冠词和形容词跟着格变：这里是 ${full}。`]));
      book = ['des', 'eines'].includes(detBase(aDet.n) ?? '') || lines.some((l) => l.includes('用第二格')) ? 'genitive' : 'c1';
    } else if (fa.startsWith('poss:') && fx.startsWith('poss:')) {
      what = '物主冠词不对';
      lines.push(`这里是 ${aDet.raw}，不是 ${xDet.raw}：看中文是谁的。`, ...caseRule());
      book = 'mein';
    } else if (fa.startsWith('poss:')) {
      what = '要用物主冠词';
      lines.push(`这里是 ${full}：中文说的是「谁的」，用 mein、dein、sein、ihr 这类词。`, ...caseRule());
      book = 'mein';
    } else if (fa === 'kein') {
      what = '要用 kein';
      lines.push(`这里是否定：${full}（「没有」名词用 kein，跟着格变）。`, ...caseRule());
      book = 'kein';
    } else if (fa.startsWith('dies:')) {
      what = '冠词用错了';
      lines.push(`这里是 ${full}（看中文：这个、哪个、每个）。`, ...caseRule());
      book = 'dieser';
    } else {
      what = '冠词用错了';
      lines.push(fa === 'def' ? `这里是 ${full}：说的是确定的那一个，用定冠词。` : fa === 'indef' ? `这里是 ${full}：说的是「一个」，用不定冠词。` : `这里是 ${full}。`, ...caseRule());
      book = 'articleUse';
    }
  }
  const aMid = aPre.slice(aDet ? 1 : 0);
  const xMid = xPre.slice(xDet ? 1 : 0);
  if (!what && aMid.map((t) => t.n).join(' ') !== xMid.map((t) => t.n).join(' ')) {
    if (!xMid.length) {
      what = '漏了一个词';
      lines.push(`空里是 ${full}，别漏了 ${aMid.map((t) => t.raw).join(' ')}。`);
    } else if (!aMid.length) {
      what = '多写了词';
      lines.push(`空里只写 ${full}。`);
    } else if (aMid.length === xMid.length && aMid.every((t, i) => adjStem(t.n) && adjStem(t.n) === adjStem(xMid[i].n))) {
      what = '形容词词尾不对';
      lines.push(`形容词词尾跟着前面的冠词、名词的性和格变：这里是 ${full}。`);
      book = 'adj';
    } else if (aMid.some((t) => NUMBER.test(t.n))) {
      what = '数词不对';
      lines.push(`空里是 ${full}（看中文）。`);
    } else {
      what = '形容词不对';
      lines.push(`空里是 ${full}（看中文）。`);
    }
  }
  if (!what && !spell && aNoun.n !== xNoun.n) {
    what = '名词词尾不对';
    const gen = aNoun.n === `${sg}s` || aNoun.n === `${sg}es`;
    const datPl = !!pl && aNoun.n === `${pl}n` && !nAmb(aNoun.n);
    const noDat = !!pl && aNoun.n === pl && xNoun.n === `${pl}n`;
    const nd = aNoun.n === `${sg}n` || aNoun.n === `${sg}en`;
    const why = gen ? '（第二格，名词加 -s）' : datPl ? '（复数第三格，名词加 -n）' : noDat ? '（复数只有第三格才加 -n）' : nd && nAmb(aNoun.n) ? `（n 变化名词：单数除了第一格都加 -n，复数也是 ${aNoun.raw}）` : nd ? '（n 变化名词：单数除了第一格都加 -n）' : '';
    lines.push(`这里是 ${aNoun.raw}${why}。`);
    book = gen ? 'genitive' : datPl || noDat ? 'plural' : nd ? 'nDecl' : undefined;
  }
  if (spell) {
    what = what ? `${what}，拼写也差一点` : '拼写差一点';
    lines.push(`拼写：${aNoun.raw}（你写的是 ${xNoun.raw}）。`);
  }
  return what ? { what, lines, book } : null;
}

/** An adjective's stem without its ending (braune → braun, kleinen → klein), or '' for non-adjective tokens. */
function adjStem(n: string): string {
  if (/^\d/.test(n) || NUMBER.test(n)) return '';
  return n.replace(/(e|en|em|er|es)$/, '');
}

// ---- verbs ------------------------------------------------------------------------------------------------------

type Tense = 'inf' | 'zuinf' | 'pres' | 'praet' | 'pp' | 'imp';
interface VTag {
  t: Tense;
  p?: Person;
}
const TENSE_ZH: Record<Tense, string> = { inf: '原形', zuinf: 'zu 不定式', pres: '现在时', praet: '过去式', pp: '完成时分词（Partizip II）', imp: '命令式' };
const MODALS = new Set(['können', 'müssen', 'wollen', 'sollen', 'dürfen', 'mögen']);

/** Every form of a verb we know, normalized, each with what it is: present, Präteritum, Partizip II, imperative,
 *  infinitive. `part` is the separable prefix; `apart` keys the forms as written with the prefix standing on its own
 *  (Wann ziehst du … ein → ziehst), else joined (weil ich einziehe → einziehe). */
function verbForms(inf: string, de: string, part: string, apart: boolean): Map<string, VTag[]> {
  const m = new Map<string, VTag[]>();
  const base = part ? inf.slice(part.length) : inf;
  const pre = apart ? '' : part;
  const add = (f: string | null | undefined, tag: VTag) => {
    if (!f) return;
    const k = normalize(f).replace(/ /g, '');
    const list = m.get(k) ?? [];
    if (!list.some((x) => x.t === tag.t && x.p === tag.p)) list.push(tag);
    m.set(k, list);
  };
  const addB = (f: string | null | undefined, tag: VTag) => f && add(pre + f, tag);
  add(inf, { t: 'inf' });
  if (apart) add(base, { t: 'inf' });
  if (part) add(`${part}zu${base}`, { t: 'zuinf' });
  const c = CONJ[inf] ?? (part ? CONJ[base] : undefined);
  if (c) {
    for (const p of PERSONS) for (const f of [c.forms[p], ...(c.alt?.[p] ?? [])]) addB(f.split(' ')[0], { t: 'pres', p });
    const ich = c.forms.ich.split(' ')[0];
    const du = c.forms.du.split(' ')[0];
    addB(ich.replace(/e$/, ''), { t: 'imp' });
    addB(ich, { t: 'imp' });
    if (c.strong && /i/.test(du) && !/i/.test(ich)) addB(du.replace(/s?t$/, ''), { t: 'imp' });
  }
  // The verb's own past when the list has it (hängte auf is not hing), else the one of the verb behind the prefix.
  const known = pastOf(inf);
  for (const p of PERSONS) for (const f of praetForms(known ? inf : base, p)) addB(f.split(' ')[0], { t: 'praet', p });
  const pp = PERFEKT[de]?.pp ?? PERFEKT[inf]?.pp ?? known?.pp?.replace(/ /g, '') ?? (part && PERFEKT[base]?.pp ? part + PERFEKT[base].pp : undefined);
  add(pp, { t: 'pp' });
  return m;
}

/** Forms a learner builds by the regular rule (schmelzte, geschmelzt, gehte): the same verb, made regular. */
function regularForms(inf: string, part: string, apart: boolean): Set<string> {
  const out = new Set<string>();
  const base = part ? inf.slice(part.length) : inf;
  const n = normalize(base).replace(/ /g, '');
  const stem = /(el|er)n$/.test(n) ? n.slice(0, -1) : n.replace(/e?n$/, '');
  const pre = apart ? '' : normalize(part);
  const insep = /^(be|ver|er|ent|emp|zer|ge|miss)/.test(n) || n.endsWith('ieren');
  for (const e of ['e', 'st', 't', 'en', 'et', 'est', 'te', 'test', 'ten', 'tet', 'ete', 'etest', 'eten', 'etet']) out.add(pre + stem + e);
  for (const pp of insep ? [`${stem}t`, `${stem}et`] : [`ge${stem}t`, `ge${stem}et`]) out.add(pre + pp);
  return out;
}

function personZh(tags: VTag[] | undefined, t: Tense): string {
  const ps = (tags ?? []).filter((x) => x.t === t && x.p).map((x) => PERSON_LABEL[x.p!]);
  return [...new Set(ps)].join(' / ');
}

function tenseBook(t: Tense, inf: string, strong: boolean): string {
  if (t === 'pp') return 'perfekt';
  if (t === 'imp') return 'imp';
  if (t === 'zuinf') return 'zuInf';
  if (t === 'praet') return inf === 'sein' || inf === 'haben' ? 'praetSein' : MODALS.has(inf) ? 'praetModal' : 'praet';
  return strong ? 'ablaut' : 'present';
}

function verbSlip(w: Word, answer: string, input: string): Slip | null {
  const inf = w.de.replace(/^sich /, '');
  if (inf.includes(' ')) return null;
  const P = sepParticle(w) ?? '';
  const part = normalize(P);
  let a = toks(answer, true);
  let x = toks(input, true);
  if (!a.length || !x.length) return null;
  // The prefix written apart (Wann ziehst du … ein?): it must be there and be this one, it is the word itself.
  let apart = false;
  if (part && a.length === 2 && a[1].n === part) {
    a = a.slice(0, 1);
    apart = true;
    if (x.length === 2 && x[1].n === part) x = x.slice(0, 1);
    else if (x.length === 1 && x[0].n === part + a[0].n) return { what: '可分动词要拆开', lines: [`主句里可分动词的前缀拆开，放到句子后面：${a[0].raw} … ${P}。`], book: 'sep' };
    else return null;
  } else if (part && a.length === 1 && x.length === 2 && x[1].n === part && part + x[0].n === a[0].n) {
    return { what: '这里前缀不拆开', lines: [`这里前缀和动词连在一起写：${a[0].raw}（从句、不定式和分词里不拆开）。`], book: 'sep' };
  }
  if (a.length !== 1 || x.length !== 1) return null;
  const A = a[0];
  const X = x[0];
  if (A.n === X.n) return null;
  const forms = verbForms(inf, w.de, part ? P : '', apart);
  const reg = regularForms(inf, part ? P : '', apart);
  const aTags = forms.get(A.n);
  const xTags = forms.get(X.n);
  const base = part ? inf.slice(P.length) : inf;
  const c = CONJ[inf] ?? CONJ[base];
  const strong = !!(c?.strong || c?.pastStrong || pastOf(inf)?.pp || strongOf(base));
  const ORDER: Tense[] = apart ? ['pres', 'praet', 'imp'] : ['pres', 'praet', 'pp', 'zuinf', 'inf', 'imp'];
  const pick = (tags: VTag[] | undefined): Tense | null => ORDER.find((t) => tags?.some((x) => x.t === t)) ?? null;
  const aT = pick(aTags);
  const xT = pick(xTags);
  const show = apart ? `${A.raw} … ${P}` : A.raw;
  if (!xTags && !reg.has(X.n)) return spellSlip(X.n, A.n) ? { what: '拼写差一点', lines: [`拼写：${show}（你写的是 ${X.raw}）。`] } : null;
  if (!aT) return { what: '动词形式不对', lines: [`这里要 ${show}。`] };
  // gehen is the infinitive or the wir / sie form: which one the sentence wants is not known here.
  if (!apart && aTags!.some((x) => x.t === 'inf') && aTags!.some((x) => x.t === 'pres') && xT && xT !== 'inf') {
    const of = xT === 'pres' || xT === 'praet' ? `${TENSE_ZH[xT]} ${personZh(xTags, xT)} 的形式` : TENSE_ZH[xT];
    return { what: '动词形式不对', lines: [`这里要 ${show}（原形，或者 ${personZh(aTags, 'pres')} 的现在时），你写的 ${X.raw} 是${of}。`], book: tenseBook('pres', inf, strong) };
  }
  if (xTags?.some((x) => x.t === 'inf') && aT !== 'inf' && !xTags.some((x) => x.t === aT)) {
    const lines = aT === 'pres' ? [`这里要按主语变位（${personZh(aTags, 'pres')}）：${show}，不是原形。`] : [`这里要${TENSE_ZH[aT]}：${show}，不是原形。`];
    return { what: aT === 'pp' ? '要用分词' : aT === 'zuinf' ? '要用 zu 不定式' : '动词没变位', lines, book: tenseBook(aT, inf, strong) };
  }
  if (xT && xT !== aT && !xTags!.some((x) => x.t === aT)) {
    return { what: '时态不对', lines: [`这里要${TENSE_ZH[aT]}：${show}（你写的 ${X.raw} 是${TENSE_ZH[xT]}）。`], book: tenseBook(aT, inf, strong) };
  }
  if (xT && (aT === 'pres' || aT === 'praet') && xTags!.some((x) => x.t === aT)) {
    const who = personZh(aTags, aT);
    return {
      what: '人称词尾不对',
      lines: [`这里的主语要 ${show}（${who}），你写的 ${X.raw} 是 ${personZh(xTags, aT)} 的形式。`],
      book: tenseBook(aT, inf, strong && aT === 'pres' && /du|er/.test(who)),
    };
  }
  if (!xTags && reg.has(X.n) && strong) {
    return { what: '不规则变化写错了', lines: [`${inf} 是不规则动词：${TENSE_ZH[aT]}是 ${show}，不是 ${X.raw}。`], book: tenseBook(aT, inf, true) };
  }
  return { what: '动词形式不对', lines: [`这里要${TENSE_ZH[aT]}：${show}。`], book: tenseBook(aT, inf, strong) };
}

// ---- adjectives ---------------------------------------------------------------------------------------------------

function adjSlip(w: Word, answer: string, input: string, shown = ''): Slip | null {
  const base = normalize(w.de).replace(/ /g, '');
  const a = toks(answer);
  const x = toks(input);
  if (a.length !== 1 || x.length !== 1) return null;
  const A = a[0];
  const X = x[0];
  const stems = base.endsWith('e') ? [base, base.slice(0, -1)] : [base];
  const rest = (n: string): string | null => {
    for (const s of stems) if (n.startsWith(s) && /^(er|st|est)?(e|en|er|es|em)?$/.test(n.slice(s.length))) return n.slice(s.length);
    return null;
  };
  const ra = rest(A.n);
  const rx = rest(X.n);
  if (ra === null || rx === null) return spellSlip(X.n, A.n) ? { what: '拼写差一点', lines: [`拼写：${A.raw}（你写的是 ${X.raw}）。`] } : null;
  if (/^e?st/.test(ra) && !/^e?st/.test(rx)) return { what: '要用最高级', lines: [`这里是最高级：${A.raw}。`], book: 'compare' };
  // etwas ruhiger, noch besser, größer als: a comparative, not an ending.
  const before = shown.slice(0, Math.max(0, shown.indexOf('___'))).trim().split(/\s+/).pop()?.toLowerCase() ?? '';
  if (ra === 'er' && rx !== 'er' && (/___\s+als\b/.test(shown) || ['etwas', 'noch', 'viel', 'immer', 'bisschen', 'deutlich', 'wesentlich', 'weit'].includes(before))) {
    return { what: '要用比较级', lines: [`这里是比较级：${A.raw}。`], book: 'compare' };
  }
  if (ra === '') return { what: '形容词不加词尾', lines: [`这里形容词不加词尾（放在 sein、werden 后面，或者当副词用）：${A.raw}。`], book: 'adj' };
  return { what: '形容词词尾不对', lines: [`形容词词尾跟着前面的冠词、名词的性和格变：这里是 ${A.raw}。`], book: 'adj' };
}

// ---- 看中文写词 (the last review, 手机复习页教学评估 4) -----------------------------------------------------------

const GENDER_ZH: Record<'m' | 'f' | 'n' | 'pl', string> = { m: '阳性', f: '阴性', n: '中性', pl: '只有复数' };
const ANY_ART = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines']);

/** 最后一次复习看中文写词: the word typed from the Chinese, no sentence. Its slips are a letter or two off, and a noun
 *  written right without its article, with ein / eine of its own gender, or in the plural. A der / die / das that
 *  cannot be the noun's (its gender) or another word stays a miss. */
export function typedSlip(input: string, w: Word, withArticle: boolean): Slip | null {
  return typedSlip1(input, w, withArticle) ?? variantsOf(w).map((x) => typedSlip1(input, x, withArticle)).find((x) => x) ?? null;
}

function typedSlip1(input: string, w: Word, withArticle: boolean): Slip | null {
  const t = toks(input, true).filter((x) => x.n !== 'sich');
  if (!t.length) return null;
  const bare = normalize(w.de.replace(/^sich /i, '')).replace(/ /g, '');
  if (!(withArticle && w.art)) {
    const got = t.map((x) => x.n).join('');
    return got !== bare && spellSlip(got, bare) ? { what: '拼写差一点', lines: [`正确拼法：${w.de}`] } : null;
  }
  const g = genderOf(w) ?? 'pl';
  const correct = `${w.art} ${w.de}`;
  const first = t[0].n;
  const hasArt = t.length > 1 && ANY_ART.has(first);
  const noun = (hasArt ? t.slice(1) : t).map((x) => x.n).join('');
  const pl = w.pl && w.pl !== '-' && !w.plOnly ? normalize(w.pl).replace(/ /g, '') : '';
  const right = noun === bare;
  const near = !right && spellSlip(noun, bare);
  const plural = !!pl && pl !== bare && noun === pl;
  if (!right && !near && !plural) return null;
  const spell = near ? ['拼写也差一点。'] : [];
  if (!hasArt) {
    if (plural) return null;
    return { what: '冠词漏了', lines: [`看中文写名词要带上冠词：${correct}（${GENDER_ZH[g]}）。名词的性是这个词的一部分，连冠词一起记。`, ...spell], book: 'g0' };
  }
  if (plural && first === 'die') return { what: '要写单数', lines: [`看中文写词写单数：${correct}，复数是 die ${w.pl}。`], book: 'plural' };
  if (first === w.art) return near ? { what: '拼写差一点', lines: [`正确拼法：${correct}`] } : null;
  if (plural) return null;
  if ((first === 'ein' && (g === 'm' || g === 'n')) || (first === 'eine' && g === 'f')) return { what: '要写定冠词', lines: [`性写对了，看中文写名词时用定冠词：${correct}。`, ...spell], book: 'articleUse' };
  // den Tisch, dem Kind, einer Frau: the gender is right, the case is not the dictionary's (der / die / das = 第一格).
  if ((OBLIQUE[first] ?? []).includes(g)) return { what: '要写第一格', lines: [`性写对了，看中文写词写原形（第一格）：${correct}。`, ...spell], book: 'c1' };
  return null;
}

/** Article forms that are not the dictionary's (第一格), and the genders each can belong to. */
const OBLIQUE: Record<string, Array<'m' | 'f' | 'n' | 'pl'>> = { den: ['m'], dem: ['m', 'n'], des: ['m', 'n'], einen: ['m'], einem: ['m', 'n'], eines: ['m', 'n'], einer: ['f'] };
