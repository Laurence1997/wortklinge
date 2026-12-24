// AI 练习 (游戏设计 rev 459): which words the 决斗场 / 批改造句 / 小作文 hand the player, and the rule check of a
// 造句 answer (场景精英 第 3 段). The model itself lives in the `ai-tutor` edge function (src/net/aiTutor.ts).

import { finiteSet, nounOf } from './finite';
import { levenshtein, normalize } from './grading';
import { checkJournal, isMistake, usesWord } from './journal';
import { isRetired, kindOf, stageOf } from './srs';
import { now, type GameState } from './state';
import type { Word } from './types';
import { fullForm, WORDS } from '../data/words';

// 三角度体检 3 (12-10): the rule check let word salad through («ziehen ziehen ziehen», «Zimmer und Problem gut»).
// A sentence now needs enough different words, a finite verb, and a subject (pronoun / article / a noun) — or an
// imperative. Still a gate, not grammar: the AI check stays the real grader where it is used. 1.0.115: every example
// sentence of the word list passes (it used to turn away «Ich hab …», «Rauchen ist verboten», «Hier passiert nichts»).
const SUBJ = new Set('ich du er sie es wir ihr man das dies dieser diese dieses der die den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen meinem meiner dein deine deinen deinem sein seine seinen seinem ihre ihren ihrem unser unsere euer eure jemand niemand alle viele wer was mir mich dir dich uns euch ihm ihn nichts etwas alles welche einige mehrere beide jeder jede jedes manche wenige noch andere solche'.split(' '));
const NOT_SUBJ = new Set('heute morgen gestern dann jetzt hier da dort und aber oder auch noch schon sehr oft immer nie bitte ja nein danke gut leider vielleicht gern gerne nicht'.split(' '));
/** Said without a verb and right all the same: Vielen Dank für …, Was für ein …!, Guten Morgen, Kein Zutritt für …. */
const NO_VERB = /^(((hey|na|ach|oh|ja|nein|hallo)[, ]+)?(vielen|herzlichen|besten|schönen|tausend) (dank|glückwunsch)|was für |wie |guten (morgen|tag|abend|appetit)|gute (nacht|reise|besserung|fahrt)|schön(en|es|e) |viel (erfolg|glück|spaß)|alles (gute|liebe)|willkommen|herzlich willkommen|frohe|fröhliche|auf wiedersehen|entschuldigung|gratulation|vorsicht|achtung|kein|keine|nicht so|sehr geehrte|liebe|lieber|zu befehl|warum so|ohne |immer |bis )/i;

const INF = /(en|eln|ern)$/i;
const AFTER_IMP = /^(mich|mir|dich|dir|uns|euch|ihn|ihm|sie|es|ihr|den|die|das|der|dem|ein|eine|einen|einem|einer|mein\w*|dein\w*|nicht|doch|mal|bitte|jetzt|nur|ruhig|zuerst|weiter|leise|am|im|in|an|auf|zu|mit|nach|für|etwas)$/i;
let OTHER: Set<string> | null = null;
/** Is this lower-case word something else than a verb: an adjective in any form, an adverb, a little word? */
function otherWord(x: string): boolean {
  if (!OTHER) {
    OTHER = new Set([...SUBJ, ...NOT_SUBJ].map(normalize));
    for (const w of WORDS) {
      if (w.pos === 'v' || w.art) continue;
      const b = normalize(w.de);
      OTHER.add(b);
      if (w.pos === 'adj') for (const e of ['e', 'en', 'em', 'er', 'es']) OTHER.add(b.replace(/e$/, '') + e).add(b.replace(/e([lr])$/, '$1') + e);
    }
  }
  return OTHER.has(normalize(x));
}

/** An article or the like: a small word between it and a noun is an adjective (das schöne Haus), not a verb. */
const BEFORE_ADJ = /^(der|die|das|den|dem|des|(ein|kein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?|(dies|jed|all|viel|einig|manch|solch|welch|beid)(e|en|em|er|es)|zwei|drei|vier|fünf)$/i;

/** Does the text look like a sentence? Returns a note when it does not. */
export function sentenceShape(text: string, minWords: number): string | null {
  const toks = text.replace(/[’'`´]s\b/g, ' es').replace(/[’'`´]/g, '').replace(/[.,;:?!"„“«»()]/g, ' ').split(/\s+/).filter(Boolean);
  const distinct = new Set(toks.map((x) => x.toLowerCase()));
  if (distinct.size < minWords) return `写一句完整的话（至少 ${minWords} 个不同的词）`;
  if (NO_VERB.test(text.trim()) || (/[\s,]bitte\s*[.!]?$/i.test(text) && toks.some((x, i) => !!nounOf(x) || (i > 0 && /^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(x))))) return null; // Ein Bier, bitte!
  const fin = finiteSet();
  /** A bare stem of a verb we know: an imperative (nimm, ruf, halt) or a spoken ich form (ich hab, ich geh). */
  const stem = (f: string) => f.length >= 3 && (fin.has(f + 'st') || fin.has(f + 't') || fin.has(f + 'en') || fin.has(f.replace(/e$/, '') + 'st') || fin.has(f.replace(/e$/, '') + 't'));
  {
    // imperative: «Mach das Fenster zu!» / «Kommen Sie bitte!» / «Sei nicht so laut.» — the first word must be a verb form
    // or stem and not a noun («Arbeit gut Haus»). 1.0.95: also without «!» («Nimm den Bus.»).
    const f = toks[0].toLowerCase();
    // Ruf, Teil, Spiel, Bremse are nouns too: an imperative when an object or an adverb follows (Teil die Pizza).
    const opens = (!nounOf(toks[0]) || AFTER_IMP.test(toks[1] ?? '')) && !BEFORE_ADJ.test(toks[0]);
    if (/!\s*$/.test(text) ? fin.has(f) || stem(f) || fin.has(f + 'n') : stem(f) && opens) return null;
    if (/^(sei|seid|seien|hab|habt|hört|gebt|kommt|geht|macht|lasst|nehmt|helft|lest|seht)$/.test(f) || (toks[1]?.toLowerCase() === 'sie' && fin.has(f))) return null;
    // «Im Notfall ruf die Polizei», «Falls du dich verirrst, frag jemanden!»: the imperative comes later.
    if (toks.some((x, i) => i > 0 && x === x.toLowerCase() && stem(x) && !fin.has(x) && fin.has(x + 'en') && !/^(laut|dank|ja|nah|weit|reich|fest|recht)$/.test(x))) return null;
  }
  const lower = (x: string) => x === x.toLowerCase();
  // «Rauchen ist hier verboten»: a verb written with a capital is the noun, the real verb follows.
  // meine Bruder: the possessive, not «ich meine».
  const mine = (i: number) => /^(meine|meinen|bitte|danke)$/i.test(toks[i]) && !/^(ich|wir|sie)$/i.test(toks[i - 1] ?? '') && !/^(ich|wir|sie|der|die|das|dein\w*|sein\w*|ihre?|unsere?)$/i.test(toks[i + 1] ?? '');
  let vi = toks.findIndex((x, i) => fin.has(x.toLowerCase()) && (lower(x) || i === 0) && !mine(i) && !(i === 0 && BEFORE_ADJ.test(x)));
  if (vi === 0 && toks.some((x, i) => i > 0 && lower(x) && fin.has(x) && i <= 2) && INF.test(toks[0])) vi = toks.findIndex((x, i) => i > 0 && lower(x) && fin.has(x));
  // ich hab, ich geh, hab ich: spoken, and written like that in chats.
  if (vi < 0) vi = toks.findIndex((x, i) => lower(x) && fin.has(x + 'e') && (toks[i - 1]?.toLowerCase() === 'ich' || toks[i + 1]?.toLowerCase() === 'ich'));
  if (vi < 0) {
    // A verb we don't have in the list (stimuliert, mildert) still is one; a typo of one we have (spilen) is named.
    const other = toks.findIndex((x, i) => i > 0 && lower(x) && /^[a-zäöüß]{2,}(t|te|ten|en|e)$/.test(x) && x.length >= 5 && !otherWord(x) && !(BEFORE_ADJ.test(toks[i - 1]) && !lower(toks[i + 1] ?? 'x')));
    if (other < 0) return '句子里要有一个变了位的动词（比如 ist / habe / kann / geht）';
    const near = [...fin].find((f) => Math.abs(f.length - toks[other].length) <= 1 && f.length >= 4 && levenshtein(f, toks[other]) === 1);
    if (near) return `动词「${toks[other]}」拼错了？是不是想写 ${near}`;
    vi = other;
  }
  const subj = toks.some((x, i) => {
    if (i === vi) return false;
    const l = x.toLowerCase();
    if (SUBJ.has(l)) return true;
    return /^[A-ZÄÖÜ]/.test(x) && x !== x.toUpperCase() && !NOT_SUBJ.has(l) && (!fin.has(l) || INF.test(l));
  });
  return subj ? null : '句子里要有主语（谁 / 什么在做这件事），命令句请用 ! 结尾';
}

/** Learned but not mastered: 半名 (stage 2) or due for review, never retired, phrases or numbers. */
export function practiceWords(s: GameState, t = now(s), pool: Word[] = WORDS): Word[] {
  const ok = (w: Word) => w.pos !== 'phr' && w.pos !== 'num' && !w.digit && w.family !== 'truhe';
  const list = pool.filter((w) => {
    const p = s.words[w.id];
    if (!p || isRetired(p) || !ok(w)) return false;
    return kindOf(s, w, t) === 'due' || stageOf(s, w, t) === 2;
  });
  // Due first (most overdue), then 半名 seen most recently.
  const due = (w: Word) => (kindOf(s, w, t) === 'due' ? 0 : 1);
  return list.sort((a, b) => due(a) - due(b) || (due(a) === 0 ? s.words[a.id].due - s.words[b.id].due : (s.words[b.id].lastSeen ?? 0) - (s.words[a.id].lastSeen ?? 0)));
}

/** n words for one practice, drawn from the first 3n candidates so repeats vary. */
export function drawPractice(s: GameState, n: number, rng: () => number, t = now(s)): Word[] {
  const cand = practiceWords(s, t).slice(0, n * 3);
  const out: Word[] = [];
  while (out.length < n && cand.length) out.push(cand.splice(Math.floor(rng() * cand.length), 1)[0]);
  return out;
}

/** 造句 by rule: the sentence uses the word, has 3+ different words, a finite verb and a subject (sentenceShape), and no article or person mistake the rules are sure of. */
export function gradeCompose(input: string, w: Word): { ok: boolean; notes: string[] } {
  const text = input.trim();
  const n = text.split(/\s+/).filter(Boolean).length;
  if (!usesWord(text, w)) return { ok: false, notes: [`句子里要用上 ${w.art ? `${w.art} ${w.de}` : w.de}（${w.zh}）`] };
  if (n < 3) return { ok: false, notes: ['写一句完整的短句（至少 3 个词）'] };
  const shape = sentenceShape(text, 3);
  if (shape) return { ok: false, notes: [shape] };
  const hints = checkJournal(text, [w]).filter(isMistake);
  return { ok: !hints.length, notes: hints.map((h) => h.text) };
}

/** 三词合击 (精英 2.0, 1.0.79) by rule: at least 2 of the elite's 3 words in one sentence of 4+ words, and no article
 *  or person mistake the rules are sure of. `used` = the words found in it. */
export function gradeCombo(input: string, ws: Word[]): { ok: boolean; notes: string[]; used: Word[] } {
  const text = input.trim();
  const n = text.split(/\s+/).filter(Boolean).length;
  const used = ws.filter((w) => usesWord(text, w));
  if (used.length < 2) return { ok: false, used, notes: [`要用上其中至少 2 个：${ws.map((w) => fullForm(w)).join(' / ')}${used.length ? `（你只用上了 ${fullForm(used[0])}）` : ''}`] };
  if (n < 4) return { ok: false, used, notes: ['写一句完整的话（至少 4 个词）'] };
  const shape = sentenceShape(text, 4);
  if (shape) return { ok: false, used, notes: [shape] };
  const hints = checkJournal(text, used).filter(isMistake);
  return { ok: !hints.length, used, notes: hints.map((h) => h.text) };
}

/** 1.0.95: the share of a talk's words used (1 when it has none), which scales its gold. */
export function duelShare(used: number, targets: number): number {
  return targets > 0 ? Math.min(1, used / targets) : 1;
}
