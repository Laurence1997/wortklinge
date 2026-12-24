// 句式攻击说的是眼前这只怪 (游戏设计 › 招式, 2026-11-19): the sentence must use the target's own noun,
// with the article its case needs. Each noun carries 0–2 sentence patterns (data: SENTENCE_TAGS);
// the first sentence in a fight uses the first pattern, the second the second, then the move greys out.

import { pluralsOf, variantsOf } from './bothRight';
import { gradeNehme, normalize, type SentenceVerdict } from './grading';
import { genderOf } from '../data/words';
import { SENTENCE_TAGS, type Pattern } from '../data/sentenceTags';
import type { Word } from './types';

export type { Pattern };

type ArtKind = 'indefAcc' | 'defAcc' | 'defNom' | 'possNom' | 'none';

export const PATTERNS: Record<Pattern, { lead: string; art: ArtKind; q?: boolean; zh: string }> = {
  moechte: { lead: 'Ich möchte', art: 'indefAcc', zh: '我想要一个' },
  brauche: { lead: 'Ich brauche', art: 'indefAcc', zh: '我需要一个' },
  nehme: { lead: 'Ich nehme', art: 'indefAcc', zh: '我要（买）' },
  moechte0: { lead: 'Ich möchte', art: 'none', zh: '我想要（不可数，不带冠词）' },
  brauche0: { lead: 'Ich brauche', art: 'none', zh: '我需要（不可数，不带冠词）' },
  woist: { lead: 'Wo ist', art: 'defNom', q: true, zh: '……在哪儿？（第一格）' },
  suche: { lead: 'Ich suche', art: 'defAcc', zh: '我在找（第四格）' },
  habe: { lead: 'Ich habe', art: 'indefAcc', zh: '我有一个' },
  mein: { lead: 'Das ist', art: 'possNom', zh: '这是我的' },
  sind: { lead: 'Das sind meine', art: 'none', zh: '这是我的（复数）' },
};

const ARTS: Record<ArtKind, Record<'m' | 'f' | 'n', string>> = {
  indefAcc: { m: 'einen', f: 'eine', n: 'ein' },
  defAcc: { m: 'den', f: 'die', n: 'das' },
  defNom: { m: 'der', f: 'die', n: 'das' },
  possNom: { m: 'mein', f: 'meine', n: 'mein' },
  none: { m: '', f: '', n: '' },
};

const CASE_ZH: Record<ArtKind, string> = {
  indefAcc: '第四格不定冠词：阳性 einen，阴性 eine，中性 ein',
  defAcc: '第四格定冠词：阳性 den，阴性 die，中性 das',
  defNom: 'Wo ist 后面是第一格：der / die / das',
  possNom: '第一格：阳性、中性 mein，阴性 meine',
  none: '不可数名词，不带冠词',
};

export function sentenceTags(w: Word): Pattern[] {
  return SENTENCE_TAGS[w.id] ?? [];
}

/** The pattern the next sentence attack on this word uses, or null when none is left. */
export function nextPattern(w: Word, used: number): Pattern | null {
  return sentenceTags(w)[used] ?? null;
}

export function expectedSentence(w: Word, p: Pattern): string {
  const P = PATTERNS[p];
  const g = (genderOf(w) ?? 'n') as 'm' | 'f' | 'n';
  const art = ARTS[P.art][g === ('pl' as string) ? 'f' : g];
  return `${P.lead} ${art ? art + ' ' : ''}${w.de}${P.q ? '?' : '.'}`;
}

const key = (v: string) =>
  normalize(v)
    .split(/\s+/)
    .filter((t) => t && t !== 'bitte' && t !== 'gern' && t !== 'gerne')
    .join(' ');

/** 两种都对 (1.0.111): Ich habe einen / ein Laptop, Ich nehme zwei Pizzen / Pizzas. */
export function gradeSentence(input: string, w: Word, p: Pattern): SentenceVerdict & { plural?: boolean } {
  const v = gradeOne(input, w, p);
  const other = v.ok ? undefined : variantsOf(w).map((x) => gradeOne(input, x, p)).find((x) => x.ok);
  return other ? { ...other, word: w } : v;
}

function gradeOne(input: string, w: Word, p: Pattern): SentenceVerdict & { plural?: boolean } {
  const correct = expectedSentence(w, p);
  // 第 2 区「Ich nehme」keeps its plural form: Ich nehme zwei Äpfel.
  if (p === 'nehme') {
    const v = gradeNehme(input, [w]);
    if (v.ok) return v;
    const n = key(input);
    if (n.startsWith('ich nehme ') && otherGroup(n.slice(10).split(' '), w, 'acc')) return { ok: true, notes: [`你写的也对。参考写法：${correct}`], correct, word: w };
    if (v.word) return v;
    return { ...v, correct, notes: [`要说眼前这只怪：${correct}`] };
  }
  const P = PATTERNS[p];
  const lead = key(P.lead);
  let n = key(input);
  // The box starts pre-filled with the lead; forgive typing it twice.
  while (n.startsWith(`${lead} ${lead}`)) n = n.slice(lead.length + 1);
  if (n === key(correct)) return { ok: true, notes: [], correct, word: w };
  const notes: string[] = [];
  // 1.0.115: any other group with this noun that is right in this case — Ich brauche meinen Stift, Ich suche einen neuen
  // Stift, Ich brauche zwei Stifte.
  if (p !== 'sind') {
    const own = n.startsWith(lead + ' ') ? n.slice(lead.length + 1) : p === 'mein' && n.startsWith('das ist ') ? n.slice(8) : '';
    if (own && otherGroup(own.split(' '), w, P.art === 'defNom' || P.art === 'possNom' ? 'nom' : 'acc', P.art === 'none')) return { ok: true, notes: [`你写的也对。参考写法：${correct}`], correct, word: w };
  }
  if (!n.startsWith(lead + ' ')) notes.push(`句型是：${P.lead} …`);
  else {
    const rest = n.slice(lead.length + 1).split(' ');
    const noun = key(w.de);
    const nounAt = rest.join(' ').endsWith(noun);
    if (!nounAt) notes.push(`要说眼前这只怪的名字：${w.de}`);
    else {
      const artIn = rest.slice(0, rest.length - noun.split(' ').length).join(' ');
      const g = (genderOf(w) ?? 'n') as 'm' | 'f' | 'n';
      const want = ARTS[P.art][g];
      if (artIn !== key(want)) notes.push(`${w.art ?? ''} ${w.de}：${CASE_ZH[P.art]}`.trim());
    }
  }
  return { ok: false, notes, correct, word: w };
}

const END = {
  acc: { m: { der: 'den', ein: 'en', adjEin: 'en', adjDer: 'en', dies: 'en' }, f: { der: 'die', ein: 'e', adjEin: 'e', adjDer: 'e', dies: 'e' }, n: { der: 'das', ein: '', adjEin: 'es', adjDer: 'e', dies: 'es' } },
  nom: { m: { der: 'der', ein: '', adjEin: 'er', adjDer: 'e', dies: 'er' }, f: { der: 'die', ein: 'e', adjEin: 'e', adjDer: 'e', dies: 'e' }, n: { der: 'das', ein: '', adjEin: 'es', adjDer: 'e', dies: 'es' } },
} as const;
const POSS = ['ein', 'mein', 'dein', 'sein', 'ihr', 'unser', 'euer'];
/** Words that may stand between the verb and the noun group (Ich brauche heute dringend einen Stift). */
const BETWEEN = /^(noch|nur|auch|jetzt|heute|morgen|immer|unbedingt|dringend|gerade|leider|schon|hier|sofort|endlich|wieder|eigentlich)$/;
const HOLDS: Record<string, 'm' | 'f' | 'n'> = { glas: 'n', tasse: 'f', flasche: 'f', kilo: 'n', liter: 'm', stueck: 'n', scheibe: 'f', dose: 'f', packung: 'f', kanne: 'f', portion: 'f', teller: 'm', loeffel: 'm' };

/** Is this group (without the verb) right around the noun: article, possessive or dieser in the case, adjectives with their
 *  endings, or the plural? `mass`: Milch, Geld — then also none at all, etwas, viel, ein Glas. Words come normalized. */
export function otherGroup(tokens: string[], w: Word, kase: 'acc' | 'nom', mass = false): boolean {
  const toks = [...tokens];
  while (toks.length > 1 && BETWEEN.test(toks[0])) toks.shift();
  const g = (genderOf(w) ?? 'n') as 'm' | 'f' | 'n' | 'pl';
  const noun = key(w.de);
  const last = toks.slice(-noun.split(' ').length).join(' ');
  const adjs = (xs: string[], end: string) => xs.length <= 2 && xs.every((x) => /^[a-z]{2,}$/.test(x) && x.endsWith(end) && !POSS.includes(x) && !/^(der|die|das|den|dem|des|einen?|keinen?|zwei|drei|vier|fuenf|viele|mehr)$/.test(x));
  if (last === noun && g !== 'pl') {
    const front = toks.slice(0, toks.length - noun.split(' ').length);
    const E = END[kase][g];
    if (!front.length) return mass;
    const [d, ...rest] = front;
    if (mass && /^(etwas|viel|mehr|genug|wenig|weniger)$/.test(d)) return !rest.length;
    if (mass && d === 'ein' && rest.join(' ') === 'bisschen') return true;
    if (mass && front.length === 2 && HOLDS[rest[0]]) return d === 'ein' + END[kase][HOLDS[rest[0]]].ein || /^(zwei|drei|vier|fuenf)$/.test(d);
    if (d === E.der) return adjs(rest, E.adjDer);
    if (d === `dies${E.dies}`) return adjs(rest, E.adjDer);
    for (const st of POSS) {
      const form = st === 'euer' && E.ein ? `eur${E.ein}` : st + E.ein;
      if (d === form && !(st === 'ein' && mass && !/^(wasser|kaffee|tee|bier|saft|eis|cola|milch|kaese)$/.test(noun))) return adjs(rest, E.adjEin);
    }
    return mass && adjs(front, E.adjEin); // kaltes Wasser
  }
  const pl = pluralsOf(w).map(key).find((x) => x === last);
  if (!pl || mass) return false;
  const front = toks.slice(0, -1);
  if (!front.length) return true;
  const [d, ...rest] = front;
  if (/^(die|meine|deine|seine|ihre|unsere|eure|diese|keine)$/.test(d)) return adjs(rest, 'en');
  if (/^(zwei|drei|vier|fuenf|sechs|sieben|acht|neun|zehn|elf|zwoelf|viele|einige|mehrere|ein paar)$/.test(d) || /^\d+$/.test(d)) return adjs(rest, 'e');
  return d === 'ein' && rest[0] === 'paar' ? adjs(rest.slice(1), 'e') : adjs(front, 'e');
}
