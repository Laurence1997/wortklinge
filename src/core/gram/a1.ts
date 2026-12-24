// A1 语法补全 (0.6.x, 游戏设计 十六「语法线」): kein 5 · mein/dein 6 · 情态动词 + 句尾不定式 8 · 可分动词现在时 12 ·
// 命令式 Geben Sie mir … 14. All of them hang on the word monster in front of you (语法教学统一框架: about eight in ten
// grammar questions change the word's own question type after the unlock): nouns get kein / mein (realDet.ts) and the
// imperative, verbs get the modal sentence end and the separable split. Every task is built from the word's own sentences.

import { EXAMPLES, caseOf, parse } from '../cloze';
import { chunks, goodOrders } from '../order';
import { firstBlock, mixUp } from '../writing';
import { expectedSentence, PATTERNS, sentenceTags } from '../sentence';
import { pick, type Rng } from '../rng';
import { genderOf } from '../../data/words';
import { CONJ, PERSONS, type Person } from '../../data/verbs';
import { MODAL_EX, MODAL_INF, SEP_EX } from '../../data/grammar/a1';
import type { Word } from '../types';
import type { GramTask } from './task';

type G = 'm' | 'f' | 'n' | 'pl';
type C = 'nom' | 'acc' | 'dat';

const EIN_FORMS = new Set(['ein', 'eine', 'einen', 'einem', 'einer']);
const DEF_FORMS = new Set(['der', 'die', 'das', 'den', 'dem']);

export interface NounSlot {
  before: string;
  art: string;
  after: string;
  zh: string;
  g: G;
  c: C;
  /** The article was ein-type (ein, eine …), not der/die/das. */
  indef: boolean;
}

/** Example slots of this noun that are exactly article + the noun ({einen Tee}, {dem Tisch}), with case and gender
 *  read off the 格位姿态 table. A der that could be nom (m) or dat (f) follows the noun's gender. */
export function nounSlots(w: Word, datOpen = true): NounSlot[] {
  if (!w.art) return [];
  const g = genderOf(w) as G | null;
  if (!g) return [];
  const out: NounSlot[] = [];
  for (const line of EXAMPLES[w.id] ?? []) {
    const p = parse(line);
    if (!p) continue;
    const toks = p.blank.split(' ');
    if (toks.length !== 2 || toks[1] !== w.de) continue;
    const art = toks[0].toLowerCase();
    if (!EIN_FORMS.has(art) && !DEF_FORMS.has(art)) continue;
    let c = caseOf(g, art) as C | null;
    if (!c && EIN_FORMS.has(art)) c = art === 'einen' ? 'acc' : art === 'einem' || art === 'einer' ? 'dat' : 'nom';
    if (!c) continue;
    if (c === 'dat' && !datOpen) continue;
    // Capitalised article at the start of the sentence: keep the capital on the answer.
    out.push({ before: p.before, art: toks[0], after: p.after, zh: p.zh, g, c, indef: EIN_FORMS.has(art) });
  }
  return out;
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();

/** Particles that change what a negation means (noch → nicht mehr, nur, auch → auch nicht): such sentences are skipped. */
export const FOCUS_PARTICLE = /\b(noch|nur|auch|schon|immer|mal|gerade|wieder|sogar|jetzt)\b/i;

const MODAL_TOKENS = new Set(Object.keys(MODAL_INF));

/** Modal sentences for this verb: its examples that already have a modal and the infinitive at the end, and the
 *  hand-written ones (MODAL_EX). Until 1.0.109 muss / möchte / kann / will were slipped into every ich-sentence, which
 *  made «Ich muss seine Adresse nicht kennen.» and «Ich muss mich, nicht daran zu denken bemühen.» */
export function modalSentences(w: Word): Array<{ de: string; zh: string }> {
  if (w.pos !== 'v' || !CONJ[w.de]) return [];
  const out: Array<{ de: string; zh: string }> = [];
  for (const line of EXAMPLES[w.id] ?? []) {
    const p = parse(line);
    if (!p || /["„“]/.test(line)) continue;
    const toks = p.before.toLowerCase().replace(/[,?!.]/g, ' ').split(/\s+/);
    if (p.blank === w.de && /^[.!?]?$/.test(p.after.trim()) && toks.some((t) => MODAL_TOKENS.has(t))) out.push({ de: tidy(`${p.before}${p.blank}${p.after}`), zh: p.zh });
  }
  for (const line of MODAL_EX[w.de] ?? []) {
    const [de, zh] = line.split('|');
    if (!out.some((x) => x.de === de)) out.push({ de, zh });
  }
  return out;
}

/** 情态动词 + 句尾不定式 (8 级, 排句里教): put the chunks in order; the modal is second, the infinitive last. */
export function modalTask(w: Word, rng: Rng): GramTask | null {
  const cands = modalSentences(w)
    .map((x) => ({ ...x, cs: chunks(x.de) }))
    .filter((x) => x.cs.length >= 3 && x.cs.length <= 6 && !!goodOrders(x.de));
  if (!cands.length) return null;
  const c = pick(rng, cands);
  const others = goodOrders(c.de)!.slice(1);
  return {
    sys: 'modal',
    prompt: `排句 · 情态动词：用「${firstBlock(c.cs)}」开头，把词块排成一句，打出整句（${w.de} 放句尾）· ${c.zh}`,
    focus: mixUp(c.cs, c.de, rng).join('  /  '),
    answer: c.de,
    ...(others.length ? { alts: others, altNote: `你的语序也对。原句：${c.de}` } : {}),
    tier: 1,
    rule: '情态动词（muss、kann、möchte…）变位放第二位，另一个动词用原形放到句尾',
    full: c.de,
    zh: c.zh,
    wordId: w.id,
  };
}

/** Separable verbs: the conjugated base and the particle, from CONJ (steige ein → steige, ein). */
export function sepParts(verb: string): { particle: string; forms: Record<Person, string> } | null {
  const c = CONJ[verb];
  if (!c) return null;
  const sp = c.forms.ich.split(' ');
  if (sp.length !== 2) return null;
  const forms = {} as Record<Person, string>;
  for (const p of PERSONS) forms[p] = c.forms[p].split(' ')[0];
  return { particle: sp[1], forms };
}

/** 可分动词现在时 (12 级): Ich ___ um sieben Uhr ___. (aufstehen) → stehe … auf. */
export function sepTask(w: Word, rng: Rng): GramTask | null {
  if (w.pos !== 'v' || !sepParts(w.de)) return null;
  const rows = SEP_EX[w.de] ?? [];
  if (!rows.length) return null;
  const line = pick(rng, rows);
  const [de, zh = ''] = line.split('|');
  const m = /^(.*)\{([^}]+)\}(.*)\[([^\]]+)\](.*)$/.exec(de);
  if (!m) return null;
  const [, a, fin, mid, part, end] = m;
  return {
    sys: 'sep',
    prompt: `可分动词：两个空，变位的部分放第二位，前缀放句尾 · ${zh}`,
    focus: tidy(`${a}___${mid}___${end}`) + `（${w.de}）`,
    answer: `${fin} … ${part}`,
    alts: [`${fin} ${part}`, tidy(`${a}${fin}${mid}${part}${end}`)],
    tier: 2,
    rule: `可分动词现在时拆开：${w.de} → ${fin} … ${part}（前缀放到句尾）`,
    full: tidy(`${a}${fin}${mid}${part}${end}`),
    zh,
    wordId: w.id,
  };
}

/** 命令式 Geben Sie mir … (14 级, 槽位造句里教): ask politely for this monster's thing. */
export function impTask(w: Word): GramTask | null {
  if (!w.art) return null;
  const pat = sentenceTags(w).find((p) => p === 'brauche' || p === 'moechte' || p === 'nehme');
  if (!pat) return null;
  const lead = PATTERNS[pat].lead;
  const obj = expectedSentence(w, pat).slice(lead.length + 1).replace(/[.?]$/, '');
  const full = `Geben Sie mir bitte ${obj}.`;
  // Brot, bitte: what is not counted goes without an article just as well (Geben Sie mir bitte Brot.).
  const bare = !w.pl && !w.plOnly && obj.endsWith(` ${w.de}`) ? [w.de, `Geben Sie mir bitte ${w.de}.`, `Geben Sie mir ${w.de}!`] : [];
  return {
    sys: 'imp',
    prompt: `命令式（Sie）：礼貌地请对方把它给你 · 请给我${w.zh.replace(/（.*?）/g, '').split(/[；;，,、/]/)[0].trim()}`,
    focus: 'Geben Sie mir bitte ___.',
    answer: obj,
    alts: [full, `Geben Sie mir ${obj}!`, ...bare],
    tier: 2,
    rule: 'Sie 的命令式：动词原形放句首，后面跟 Sie（Geben Sie mir …），给的东西用第四格',
    full,
    wordId: w.id,
  };
}
