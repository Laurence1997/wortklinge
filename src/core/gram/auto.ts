// 冷门核心语法从例句自动找题 (1.0.50, Lucas 2026-12-04 语法体检 选 3): 可分动词、mir / dir、反身代词、am / um / im 和
// war / hatte had only a dozen or two hand-written sentences each, so they came up in under one grammar question in a
// hundred. These generators find the same rule in the word's own example sentences (语法教学统一框架: the rule is
// tested in a sentence the player has met), and the hand-written rows stay as well. Answers are always the sentence's
// own words, so a right answer is never graded wrong; Claude 复查 (gramBlock) takes out sentences that read badly.

import { pick, type Rng } from '../rng';
import type { Word } from '../types';
import type { GramTask } from './task';
import { exampleLines } from './lines';
import { sepParts } from './a1';
import { DAT_PRON_ZH } from '../../data/grammar/a1b';
import { REFL_ZH } from '../../data/grammar/reflexive';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PREP_BEFORE = /\b(mit|bei|von|zu|nach|aus|seit|außer|gegenüber|für|ohne|gegen|durch|um|an|auf|in|über|unter|vor|hinter|neben|zwischen|wie|als)\s*$/i;

function blank(w: Word, sys: GramTask['sys'], de: string, zh: string, at: number, ans: string, prompt: string, hint: string, rule: string): GramTask {
  return {
    sys,
    prompt: `${prompt} · ${zh}`,
    focus: `${de.slice(0, at)}___${de.slice(at + ans.length)}${hint ? `（${hint}）` : ''}`,
    answer: ans,
    tier: 1,
    rule,
    full: de,
    zh,
    wordId: w.id,
  };
}

/** Every task one generator can make on this word (for 复查 and tests); the game picks one at random. */
export type Many = (w: Word, level: number) => GramTask[];

// ---- 可分动词 (12 级) ----------------------------------------------------------------------------------------

/** «Ich stehe um sieben auf.»: a present form of this verb's base and its particle at the end of the clause. */
export const sepAll: Many = (w) => {
  if (w.pos !== 'v') return [];
  const sp = sepParts(w.de);
  if (!sp) return [];
  const forms = [...new Set(Object.values(sp.forms))].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(^|[\\s,])(${forms.map(esc).join('|')})\\s([^,.!?]*?)\\s(${esc(sp.particle)})(?=[,.!?]|$)`, 'i');
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = re.exec(de);
    if (!m) continue;
    const fin = m[2];
    const start = m.index + m[1].length;
    const mid = m[3];
    const end = start + fin.length + 1 + mid.length + 1 + m[4].length;
    // Only main clauses with the verb in second place: a modal or a subordinate clause keeps the verb whole.
    if (/\b(dass|weil|wenn|ob|als|damit|obwohl|bevor|nachdem|bis|während|der|die|das)\s*$/i.test(de.slice(0, start)) && /,/.test(de.slice(0, start))) continue;
    out.push({
      sys: 'sep',
      prompt: `可分动词：两个空，变位的部分放第二位，前缀放句尾 · ${zh}`,
      focus: `${de.slice(0, start)}___ ${mid} ___${de.slice(end)}（${w.de}）`.replace(/\s+/g, ' ').trim(),
      answer: `${fin} … ${m[4]}`,
      alts: [`${fin} ${m[4]}`, de],
      tier: 2,
      rule: `可分动词现在时拆开：${w.de} → ${fin} … ${m[4]}（前缀放到句尾）`,
      full: de,
      zh,
      wordId: w.id,
    });
  }
  return out;
};

// ---- 与格代词 mir / dir (15 级) ------------------------------------------------------------------------------

/** Verbs whose person is in the dative (helfen, gefallen …), also with a particle (zuhören, wehtun). */
export const DAT_LEMMAS = [
  'helfen', 'gefallen', 'schmecken', 'gehören', 'danken', 'passen', 'fehlen', 'antworten', 'gratulieren', 'folgen', 'vertrauen',
  'zuhören', 'zuschauen', 'zusehen', 'wehtun', 'leidtun', 'raten', 'schaden', 'begegnen', 'widersprechen', 'verzeihen', 'zustimmen',
  'nützen', 'ähneln', 'drohen', 'auffallen', 'einfallen', 'gelingen', 'misslingen', 'schwerfallen', 'leichtfallen', 'glauben',
  'stehen', 'gratulieren', 'zuwinken', 'zulächeln', 'beistehen', 'gehorchen', 'imponieren', 'vorkommen', 'reichen', 'genügen',
];
const DAT_SET = new Set(DAT_LEMMAS);
const DAT_TOK = /(^|[\s,])(mir|dir|ihm|uns|euch|Ihnen)(?=[\s,.!?])/g;

export const datPronAll: Many = (w) => {
  if (w.pos !== 'v' || !DAT_SET.has(w.de)) return [];
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const hits = [...de.matchAll(DAT_TOK)];
    if (hits.length !== 1) continue;
    const m = hits[0];
    const at = (m.index ?? 0) + m[1].length;
    if (PREP_BEFORE.test(de.slice(0, at))) continue;
    // A second person in the dative or accusative would make the blank ambiguous (Ich gebe ihm …).
    if (/\b(mich|dich|ihn)\b/.test(de)) continue;
    out.push(
      blank(w, 'datPron', de, zh, at, m[2], `与格代词：${w.de} 后面的人用第三格`, DAT_PRON_ZH[m[2]] ?? '', `${w.de} 要第三格：ich → mir，du → dir，er → ihm，sie → ihr，wir → uns，ihr → euch，Sie → Ihnen`),
    );
  }
  return out;
};

// ---- 反身代词 (35 级；与格 81 级) -----------------------------------------------------------------------------

const REFL_TOK = /(^|[\s,])(mich|dich|sich|uns|euch|mir|dir)(?=[\s,.!?])/g;

export const mirrorAll: Many = (w, level) => {
  if (w.pos !== 'v' || !w.refl) return [];
  const dat = w.refl.includes('|Dat');
  if (dat && level < 81) return [];
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const hits = [...de.matchAll(REFL_TOK)].filter((m) => !PREP_BEFORE.test(de.slice(0, (m.index ?? 0) + m[1].length)));
    if (hits.length !== 1) continue;
    const m = hits[0];
    const ans = m[2];
    if ((ans === 'mir' || ans === 'dir') !== dat && ans !== 'sich' && ans !== 'uns' && ans !== 'euch') continue;
    // The pronoun has to belong to the subject: «sich» needs no check; «mich» needs ich, «dich» du, «uns» wir, «euch» ihr.
    const subj: Record<string, RegExp> = { mich: /\bich\b/i, mir: /\bich\b/i, dich: /\bdu\b/i, dir: /\bdu\b/i, uns: /\bwir\b/i, euch: /\bihr\b/i };
    if (subj[ans] && !subj[ans].test(de)) continue;
    if (ans === 'sich' && /\b(ich|du|wir)\b/i.test(de) && !/\b(er|sie|es|man|Sie)\b/.test(de)) continue;
    const at = (m.index ?? 0) + m[1].length;
    out.push(
      blank(
        w,
        'mirror',
        de,
        zh,
        at,
        ans,
        `反身代词：${w.de} 是反身动词，填和主语一致的反身代词`,
        REFL_ZH[ans] ?? '',
        dat
          ? '句子里已经有第四格宾语时，反身代词用第三格：mir, dir, sich, uns, euch, sich'
          : '反身代词（第四格）：mich, dich, sich, uns, euch, sich（Sie 也用 sich）',
      ),
    );
  }
  return out;
};

// ---- 时间介词 am / um / im (10 级) ---------------------------------------------------------------------------

const DAYS = 'Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Wochenende|Vormittag|Nachmittag|Mittag|Abend|Morgen';
const MONTHS = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter';
const TIME_RE = new RegExp(`(^|[\\s,])(am|um|im|Am|Um|Im) (?=(?:${DAYS})\\b|\\d{1,2}(?:[.:]\\d\\d)? Uhr\\b|halb (?:eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)\\b|Viertel (?:vor|nach)\\b|(?:${MONTHS})\\b)`);

export const timePrepAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = TIME_RE.exec(de);
    if (!m) continue;
    // «am Morgen» only as a time of day, not «morgen» (tomorrow) — the capital M already says so; skip «am Montagmorgen» style compounds
    // (the regex needs a word end) and sentences with a second am/um/im (which one is asked would be unclear).
    if ((de.match(/\b(am|um|im)\b/gi) ?? []).length > 1) continue;
    const at = m.index + m[1].length;
    out.push(blank(w, 'timePrep', de, zh, at, m[2], '时间介词：填 am / um / im（夜里是 in der）', '', '星期、一天的时段、周末用 am；钟点用 um；月份、季节用 im；夜里说 in der Nacht'));
  }
  return out;
};

// ---- war / hatte (21 级) -------------------------------------------------------------------------------------

const PRAET_RE = /(^|[\s,])(war|warst|waren|wart|hatte|hattest|hatten|hattet|War|Warst|Waren|Hatte|Hattest|Hatten)(?=[\s,.!?])/;

export const praetSeinAll: Many = (w) => {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = PRAET_RE.exec(de);
    if (!m) continue;
    // One past form only (two would leave the second as a give-away or a second blank).
    if ((de.match(/\b(war|warst|waren|wart|hatte|hattest|hatten|hattet)\b/gi) ?? []).length > 1) continue;
    const at = m.index + m[1].length;
    const sein = /^w/i.test(m[2]);
    out.push(
      blank(
        w,
        'praetSein',
        de,
        zh,
        at,
        m[2],
        `过去式：填 ${sein ? 'sein' : 'haben'} 的过去式`,
        `${sein ? 'sein' : 'haben'}，过去式`,
        sein ? 'sein 的过去式：war, warst, war, waren, wart, waren（说过去的状态多用 war，不用 ist gewesen）' : 'haben 的过去式：hatte, hattest, hatte, hatten, hattet, hatten',
      ),
    );
  }
  return out;
};

/** One random task of a Many generator, or null. */
export const one = (all: Many) => (w: Word, rng: Rng, level = 200): GramTask | null => {
  const xs = all(w, level);
  return xs.length ? pick(rng, xs) : null;
};
