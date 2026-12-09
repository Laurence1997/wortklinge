// 写作接语法 (Lucas 2026-12-09 选 2, 1.0.73): after the AI corrects a sentence or a 小作文, each correction is matched
// to the 语法书 entry it is about and counted there as one wrong answer (and on that grammar's 弱项 statistics, so
// battles ask it more). Done here, on the client, from the correction itself (bad → fix) and the AI's Chinese reason:
// the server prompt stays as it is. AI corrections are not answers, so nothing is ever counted right from writing.
//
// From level 81 a 小作文 also names two learned grammar points to try (the weakest first) and says afterwards which
// ones the text used, found by the patterns below. Only a suggestion: grading and rewards don't depend on it.

import type { Rng } from '../rng';
import type { GameState } from '../state';
import { ENTRY_DEFS, type EntryDef } from '../../data/rulesBookDefs';
import { GRAM_LV } from './hook';
import { noteGram } from './pickGram';
import { isLit, noteBook } from './bookStat';
import type { GramSys } from './task';

export interface AiError {
  bad: string;
  fix: string;
  why: string;
}

export const WRITE_CFG = { maxPerText: 3, targetsFrom: 81, targets: 2 };

const SUB_CONJ = /\b(weil|dass|wenn|ob|obwohl|nachdem|bevor|damit|sobald|während|bis|seit|seitdem|als|falls|sodass)\b/i;
const DAT_PREP = /\b(mit|bei|von|zu|aus|nach|seit|zum|zur|beim|vom)\b/i;
const ACC_PREP = /\b(für|ohne|gegen|durch|um)\b/i;
const TWO_PREP = /\b(in|an|auf|über|unter|vor|hinter|neben|zwischen|im|am|ins|ans)\b/i;
const PRONOUN = /\b(mich|mir|dich|dir|ihn|ihm|ihr|uns|euch|ihnen|Ihnen)\b/;
const ADJ_PREP_WORDS = /\b(stolz|interessiert|zufrieden|abhängig|verantwortlich|gespannt|neidisch|verliebt|verheiratet|einverstanden|überzeugt|sauer|wütend|bekannt|typisch|gewöhnt|fertig|Angst|Lust|Interesse|Hoffnung)\b/;

const words = (x: string) => x.toLowerCase().replace(/[.,!?;:„“”"»«]/g, ' ').split(/\s+/).filter(Boolean);
const sameWords = (a: string, b: string) => {
  const x = words(a).sort().join(' ');
  return x.length > 0 && x === words(b).sort().join(' ') && words(a).join(' ') !== words(b).join(' ');
};

/** The 语法书 entry one AI correction is about, or null when it can't be told (spelling, word choice, style). */
export function entryOfCorrection(e: AiError): string | null {
  const bad = e.bad ?? '';
  const fix = e.fix ?? '';
  const why = e.why ?? '';
  if (!bad && !why) return null;
  // Same words, other order: a word-order rule.
  if (bad && fix && sameWords(bad, fix)) {
    if (SUB_CONJ.test(bad) || /从句/.test(why)) return 'subClause';
    if (/句末|句尾|最后|原形|不定式|分词/.test(why) && !/第二位/.test(why)) return 'klammer';
    return 'v2';
  }
  if (/形容词.{0,6}词尾|词尾.{0,6}形容词/.test(why)) return 'adj';
  if (/第二虚拟|虚拟式/.test(why)) return 'k2';
  if (/被动/.test(why)) return 'passive';
  if (/关系代词|关系从句/.test(why)) return /, was\b/.test(fix) ? 'relWas' : 'relative';
  if (/反身/.test(why)) return 'mirror';
  if (/可分/.test(why)) return 'sep';
  if (/过去分词|完成时|助动词/.test(why)) return 'perfekt';
  if (/情态动词/.test(why)) return /gemusst|gesollt|gekonnt|gedurft|gewollt/.test(bad) ? 'modalPerf' : 'modal';
  if (/介词/.test(why)) {
    if (ADJ_PREP_WORDS.test(bad)) return 'adjPrep';
    if (/第三格|第四格|格/.test(why)) {
      if (TWO_PREP.test(bad) && /双向|Wo|Wohin|位置|方向/.test(why)) return 'p3';
      if (DAT_PREP.test(bad)) return 'p1';
      if (ACC_PREP.test(bad)) return 'p2';
      if (TWO_PREP.test(bad)) return 'p3';
    }
    return 'p5';
  }
  if (/语序|第二位|动词.{0,8}(位置|末尾|最后|句尾|放)/.test(why)) return SUB_CONJ.test(bad) ? 'subClause' : 'v2';
  if (/zu ?\+|不定式/.test(why)) return 'zuInf';
  // A case error right after a preposition is the preposition's case.
  if (/第[三四]格/.test(why) && /^\s*\S+/.test(bad)) {
    const first = bad.trim().split(/\s+/)[0];
    if (DAT_PREP.test(first) && first.length <= 5) return 'p1';
    if (ACC_PREP.test(first) && first.length <= 5) return 'p2';
  }
  if (/第[二三四]格|宾格|与格|属格/.test(why)) return PRONOUN.test(bad) || PRONOUN.test(fix) ? 'c2' : 'c1';
  if (/复数/.test(why)) return 'plural';
  if (/\bkein|\bnicht/.test(why) && /\b(kein\w*|nicht)\b/.test(bad + ' ' + fix)) return 'kein';
  if (/冠词|阳性|阴性|中性|词性/.test(why)) return 'g0';
  if (/变位/.test(why)) return 'present';
  return null;
}

/** Count the corrections of one AI verdict on their entries (wrong only). Returns the entry ids counted. */
export function noteWriting(s: GameState, errors: readonly AiError[] | undefined): string[] {
  const ids: string[] = [];
  for (const e of Array.isArray(errors) ? errors : []) {
    const id = entryOfCorrection(e);
    if (id && !ids.includes(id) && ENTRY_DEFS.some((d) => d.id === id)) ids.push(id);
    if (ids.length >= WRITE_CFG.maxPerText) break;
  }
  for (const id of ids) {
    noteBook(s, id, false);
    const sys = ENTRY_DEFS.find((d) => d.id === id)?.boards?.find((b) => GRAM_LV[b as GramSys] !== undefined);
    if (sys) noteGram(s, sys, false);
  }
  return ids;
}

/** Does a text use this grammar point at all (小作文 targets)? Only entries listed here can be targets. */
export const USE_RE: Record<string, RegExp> = {
  subClause: /, (weil|dass|wenn|ob|obwohl|bevor|nachdem|damit|sobald)\b/i,
  relative: /, (der|die|das|den|dem|denen|dessen|deren) [^,.!?]* [a-zäöüß]+[,.!?]/,
  zuInf: /\bzu [a-zäöüß]{3,}en\b|\b[a-zäöüß]+zu[a-zäöüß]{3,}en\b/,
  connAdv: /\b(deshalb|deswegen|trotzdem|darum|sonst)\b/i,
  k2: /\b(würde|würdest|würden|hätte|hättest|hätten|wäre|wärst|wären|könnte|könnten)\b/i,
  future: /\b(werde|wirst|wird|werden|werdet) [^.!?,]* [a-zäöüß]{3,}en\b/,
  passive: /\b(wird|werden|wurde|wurden) [^.!?,]*\bge[a-zäöüß]+(t|en)\b/,
  alsWenn: /(^|, )(als|wenn) /i,
  plq: /\b(hatte|hatten|hattest|war|waren|warst) [^.!?,]*\bge[a-zäöüß]+(t|en)\b/,
  nachdem: /\b(nachdem|bevor)\b/i,
  indirect: /, (ob|wie|wo|warum|wann|was|wer) /,
  lassen: /\b(lasse|lässt|lassen|ließ|ließen)\b/i,
  genitive: /\b(des|eines|meines|deines|seines|unseres)\b/,
  adjPrep: /\b(stolz auf|zufrieden mit|interessiert an|abhängig von|verantwortlich für|gespannt auf|Angst vor|Lust auf|Interesse an)\b/,
  sodass: /\bsodass\b|\bso [a-zäöüß]+, dass\b/i,
  ohneZu: /\b(ohne|statt|anstatt) [^,.!?]*\bzu [a-zäöüß]+en\b/i,
  relWas: /\b(alles|etwas|nichts|vieles|das), was\b/i,
  genPrep: /\b(wegen|trotz|während|statt|innerhalb|außerhalb)\b/i,
  dblConj: /\b(entweder|weder|sowohl|nicht nur|je [a-zäöüß]+er)\b/i,
  tempClause: /(^|, )(während|seit|seitdem|bis|sobald) /i,
  k1: /\b(sei|habe|werde|könne|müsse|solle) [^.!?]*\b/,
  passAlt: /\b(ist|sind|war|waren) [^.!?,]* zu [a-zäöüß]+en\b|\blässt sich\b|\b[a-zäöüß]+bar\b/,
  nominal: /\b(wegen|trotz|nach|vor|während|seit|bei|dank) (des|der|dem|meines|meiner|meinem|unseres|unserer|unserem|seines|seiner|seinem)\b/i,
  modalPerf: /\b(hätte|hätten|hättest|habe|hat|haben) [^,.!?]*[a-zäöüß]+en (müssen|können|sollen|dürfen|wollen)\b/,
  k2Past: /\b(hätte|hätten|hättest|wäre|wären|wärst) [^.!?]*\b(ge[a-zäöüß]+(t|en)|worden)\b/,
  concess: /\b(zwar|einerseits|wenngleich)\b/i,
  b2Conj: /\b(indem|sofern|soweit|wohingegen)\b/i,
  nomPrep: /\b(aufgrund|infolge|angesichts|mithilfe|anhand|bezüglich|hinsichtlich)\b/i,
  irgend: /\birgend(wo|wann|wie|was|etwas|jemand|ein)/i,
};

/** Two grammar points to try in a 小作文 (from level 81): learned, checkable, weakest (then least practised) first. */
export function essayTargets(s: GameState, rng: Rng = Math.random): EntryDef[] {
  if (s.level < WRITE_CFG.targetsFrom) return [];
  const book = s.gram?.book ?? {};
  const pool = ENTRY_DEFS.filter((e) => USE_RE[e.id] && isLit(e, s.level, s.gram?.boards ?? []) && (e.cefr === 'B1' || e.cefr === 'B2' || e.lv >= 23));
  const score = (e: EntryDef) => {
    const [r, n] = book[e.id] ?? [0, 0];
    // Laplace accuracy, plus a little noise so the same two don't come every time.
    return (r + 1) / (n + 2) + rng() * 0.15;
  };
  return pool
    .map((e) => ({ e, k: score(e) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, WRITE_CFG.targets)
    .map((x) => x.e);
}

/** Which of the targets the text used. */
export function targetsUsed(text: string, targets: readonly EntryDef[]): { used: EntryDef[]; missed: EntryDef[] } {
  const used = targets.filter((e) => USE_RE[e.id]?.test(text));
  return { used, missed: targets.filter((e) => !used.includes(e)) };
}
