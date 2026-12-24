// 写作接语法 (Lucas 2026-12-09 选 2, 1.0.78): after the AI corrects a sentence or a 小作文, each correction is matched
// to the 语法书 entry it is about and counted there as one wrong answer (and on that grammar's 弱项 statistics, so
// battles ask it more). Done here, on the client, from the correction itself (bad → fix) and the AI's Chinese reason:
// the server prompt stays as it is. AI corrections are not answers, so nothing is ever counted right from writing.
//
// A 小作文 also names two learned grammar points to try (the weakest first) and says afterwards which ones the text
// used, found by the patterns below. Only a suggestion: grading and rewards don't depend on it. 1.0.78 started this
// at level 81; Lucas 2026-12-10 (选 15) moved it to level 20, where the 小作文 opens, and added 完成时, war / hatte, 情态动词
// and kein as targets (from level 40 the too-early ones, 情态动词 and kein, no longer come).
//
// AI 对话 小目标 (same choice): a talk on the duel engine (冒险者聊天, 剧本) opens with one grammar point to use N times
// (duelGoal), each line the player sends is checked here by the same patterns (goalHits). The AI request is not
// changed and the goal pays nothing.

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

export const WRITE_CFG = { maxPerText: 3, targetsFrom: 20, targets: 2, earlyCut: 40, earlyLv: 20 };
/** AI 对话 小目标: use it twice; once for a structure taught from level 81 on. */
export const GOAL_CFG = { need: 2, needHigh: 1, highFrom: 81 };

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

// Word edges by letters, not \b: JavaScript's \b treats ä ö ü ß as non-word characters, so 「Brötchen」 would hold a
// word 「tchen」.
const L = 'A-Za-zÄÖÜäöüß';
const AUX = String.raw`\b(?:[Hh]abe|[Hh]ast|[Hh]at|[Hh]aben|[Hh]abt|[Bb]in|[Bb]ist|[Ii]st|[Ss]ind|[Ss]eid)\b`;
/** A past participle: ge-…-t/-en (also after a separable prefix), be-/ver-/er-… without ge-, or -iert; not after zu,
 *  and not the common adjectives that look like one (bekannt, bereit, kompliziert …). */
const PART = String.raw`(?<!(?:^|\s)zu\s)(?<![${L}])(?!(?:bekannt|bereit|beliebt|berühmt|bestimmt|verrückt|verschieden|verwandt|entspannt|kompliziert)(?![${L}]))(?:(?:ab|an|auf|aus|ein|mit|vor|zu|zurück|weg|los|nach|her|hin|fest|kennen|teil)?ge(?!gen\b|nug\b|rade\b|rne?\b|stern\b|sund\b|recht\b|mein\b|wiss\b|nau\b)[a-zäöüß]{2,}(?:t|en)|(?:be|ver|er|ent|zer|emp|miss)[a-zäöüß]{2,}(?:t|en)|[a-zäöüß]{3,}iert)(?![${L}])`;
const MODAL = String.raw`\b(?:[Kk]ann|[Kk]annst|[Kk]önnen|[Kk]önnt|[Mm]uss|[Mm]usst|[Mm]üssen|[Mm]üsst|[Ww]ill|[Ww]illst|[Ww]ollen|[Ww]ollt|[Ss]oll|[Ss]ollst|[Ss]ollen|[Ss]ollt|[Dd]arf|[Dd]arfst|[Dd]ürfen|[Dd]ürft|[Mm]öchte|[Mm]öchtest|[Mm]öchten|[Mm]öchtet)\b`;

/** Does a text use this grammar point at all (小作文 targets, AI 对话 小目标)? Only entries listed here can be targets. */
export const USE_RE: Record<string, RegExp> = {
  // Lucas 2026-12-10 (选 15): the A1/A2 ones the 小作文 can now ask from level 20.
  // The participle closes the clause (「Ich bin zum ersten Mal hier」 is no perfect), or stands before the auxiliary at the
  // end of a subordinate clause (…, weil ich Pizza gegessen habe).
  perfekt: new RegExp(`${AUX}[^.!?,;]*?${PART}\\s*(?=[.!?,;]|$|\\s(?:und|oder|aber|denn|sondern)\\b)|${PART}\\s+${AUX}\\s*(?=[.!?,;]|$)`),
  praetSein: /\b(?:[Ww]ar|[Ww]arst|[Ww]aren|[Ww]art|[Hh]atte|[Hh]attest|[Hh]atten|[Hh]attet)\b/,
  // A modal with an infinitive closing the clause (「Ich möchte einen Kaffee」 is the full verb, not counted).
  modal: new RegExp(`${MODAL}[^.!?,;]*\\s[a-zäöüß]{2,}(?:en|ern|eln|n)\\s*(?=[.!?,;]|$)`),
  kein: /\b[Kk]ein(?:e|en|em|er|es)?\b/,
  subClause: /, (weil|dass|wenn|ob|obwohl|bevor|nachdem|damit|sobald)\b/i,
  relative: /, (der|die|das|den|dem|denen|dessen|deren) [^,.!?]* [a-zäöüß]+[,.!?]/,
  zuInf: /\bzu [a-zäöüß]{3,}en\b|\b[a-zäöüß]+zu[a-zäöüß]{3,}en\b/,
  connAdv: /\b(deshalb|deswegen|trotzdem|darum|daher|sonst|außerdem|zudem)\b/i,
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
  concess: /\b(zwar|einerseits|wenngleich|dennoch|selbst wenn)\b/i,
  b2Conj: /\b(indem|sofern|soweit|wohingegen)\b/i,
  nomPrep: /\b(aufgrund|infolge|angesichts|mithilfe|anhand|bezüglich|hinsichtlich)\b/i,
  irgend: /\birgend(wo|wann|wie|was|etwas|jemand|ein)/i,
  // 1.0.114 语法书补全 (degree is left out: every text has a sehr).
  timeAdv: /\b(jede[nsr]? (Tag|Morgen|Abend|Monat|Woche|Jahr|Wochenende|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|(letzte|nächste)[ns]? (Monat|Woche|Jahr|Wochenende|Mal)|morgens|abends|montags|zum (ersten|letzten|zweiten) Mal|[a-zäöüß]+mal (pro|am|in der|im))\b/i,
  negWord: /\b(nichts|niemand(en|em)?|nie|niemals|nirgends|nirgendwo|(gar|überhaupt) (nicht|kein[a-z]*)|nicht einmal|nicht mal|auch (nicht|kein[a-z]*)|kaum)\b/i,
  alsOb: /\bals (ob|wenn)\b[^.!?]*\b(wäre|hätte|würde|könnte|wüsste|käme|müsste)|\bals (wäre|hätte|würde|könnte|wüsste|käme|gäbe|ginge|müsste|sei)/i,
  // dagegen only where it compares (Er dagegen trinkt Tee. Dagegen ist es im Süden warm.), not „ich habe nichts dagegen“.
  contrast: /\b(hingegen|wohingegen|stattdessen|im (Gegensatz|Vergleich|Unterschied) (zu|zum|zur)|anders als)\b|\b(ich|du|er|sie|wir|ihr|man) dagegen [a-zäöüß]+|(?:^|[.!?] )dagegen (?!bin|habe|hat|haben|spricht|stimm)[a-zäöüß]+|\bwährend (ich|du|er|sie|es|wir|ihr|man|der|die|das|viele|manche|andere|mein[a-z]*|in|im)\b/i,
  condAlt: /\b(ansonsten|andernfalls|je nach|je nachdem|vorausgesetzt,? dass|es sei denn|unter der Bedingung)\b/i,
  textLink: /(?:^|[.!?] )(Dabei|Dadurch|Damit(?! (ich|du|er|sie|es|wir|ihr|man)\b)|Danach|Dort|Darin|Darüber|Außerdem|Allerdings|Dies|Diese[rs]?) /,
};

/** Grammar points a text can be asked to use: checkable, learned (lit), and from level 40 not the too-early ones. */
export function goalPool(s: GameState): EntryDef[] {
  return ENTRY_DEFS.filter((e) => USE_RE[e.id] && isLit(e, s.level, s.gram?.boards ?? []) && !(s.level >= WRITE_CFG.earlyCut && e.lv < WRITE_CFG.earlyLv));
}

/** Weakest first: Laplace accuracy, plus a little noise so the same ones don't come every time. */
function byWeakness(s: GameState, pool: EntryDef[], rng: Rng): EntryDef[] {
  const book = s.gram?.book ?? {};
  const score = (e: EntryDef) => {
    const [r, n] = book[e.id] ?? [0, 0];
    return (r + 1) / (n + 2) + rng() * 0.15;
  };
  return pool
    .map((e) => ({ e, k: score(e) }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.e);
}

/** Two grammar points to try in a 小作文 (from level 20): learned, checkable, weakest (then least practised) first. */
export function essayTargets(s: GameState, rng: Rng = Math.random): EntryDef[] {
  if (s.level < WRITE_CFG.targetsFrom) return [];
  return byWeakness(s, goalPool(s), rng).slice(0, WRITE_CFG.targets);
}

export interface DuelGoal {
  id: string;
  tab: string;
  need: number;
}

/** AI 对话 小目标: one learned grammar point to use `need` times, weakest first; `prefer` (entry ids, e.g. the grammar
 *  the adventurer brings into the talk) first when any of them can be a goal. Null when nothing fits. */
export function duelGoal(s: GameState, prefer: readonly string[] = [], rng: Rng = Math.random): DuelGoal | null {
  const pool = goalPool(s);
  const pref = pool.filter((e) => prefer.includes(e.id));
  const e = byWeakness(s, pref.length ? pref : pool, rng)[0];
  if (!e) return null;
  return { id: e.id, tab: e.tab, need: e.lv >= GOAL_CFG.highFrom ? GOAL_CFG.needHigh : GOAL_CFG.need };
}

/** How many times one line uses the grammar point (0 when it can't be checked). */
export function goalHits(text: string, id: string): number {
  const re = USE_RE[id];
  if (!re || !text) return 0;
  return text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`))?.length ?? 0;
}

/** Which of the targets the text used. */
export function targetsUsed(text: string, targets: readonly EntryDef[]): { used: EntryDef[]; missed: EntryDef[] } {
  const used = targets.filter((e) => USE_RE[e.id]?.test(text));
  return { used, missed: targets.filter((e) => !used.includes(e)) };
}
