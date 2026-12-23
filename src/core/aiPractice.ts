// AI 练习 (游戏设计 rev 459): which words the 决斗场 / 批改造句 / 小作文 hand the player, and the rule check of a
// 造句 answer (场景精英 第 3 段). The model itself lives in the `ai-tutor` edge function (src/net/aiTutor.ts).

import { checkJournal, usesWord } from './journal';
import { isRetired, kindOf, stageOf } from './srs';
import { now, type GameState } from './state';
import type { Word } from './types';
import { fullForm, WORDS } from '../data/words';
import { CONJ } from '../data/verbs';
import { STRONG_VERBS } from '../data/grammar/strongVerbs';
import { LEX_PAST } from '../data/lexicon';

// 三角度体检 3 (12-10): the rule check let word salad through («ziehen ziehen ziehen», «Zimmer und Problem gut»).
// A sentence now needs enough different words, a finite verb, and a subject (pronoun / article / a noun) — or «!»
// for an imperative. Still a gate, not grammar: the AI check stays the real grader where it is used.
const IRREG_FINITE = 'war warst waren wart hatte hattest hatten hattet wurde wurdest wurden wurdet würde würdest würden würdet wäre wärst wären wärt hätte hättest hätten hättet kann kannst können könnt konnte konntest konnten könnte könntest könnten muss musst müssen müsst musste musstest mussten müsste müssten will willst wollen wollt wollte wolltest wollten soll sollst sollen sollt sollte solltest sollten darf darfst dürfen dürft durfte durften dürfte mag magst mögen mögt mochte mochten möchte möchtest möchten möchtet weiß weißt wissen wisst wusste wussten gibt gab gaben ging gingen kam kamen sah sahen stand standen fand fanden lag lagen saß saßen tat taten brachte dachte kannte nannte rannte';
let FINITE: Set<string> | null = null;
function finiteSet(): Set<string> {
  if (FINITE) return FINITE;
  const set = new Set(IRREG_FINITE.split(' '));
  for (const c of Object.values(CONJ)) {
    for (const f of Object.values(c.forms)) set.add(f.split(' ')[0].toLowerCase());
    for (const l of Object.values(c.alt ?? {})) for (const f of l ?? []) set.add(f.split(' ')[0].toLowerCase());
    const wir = c.forms.wir.split(' ')[0].toLowerCase();
    const stem = wir.replace(/e?n$/, '');
    if (stem.length >= 2) for (const e of ['te', 'test', 'ten', 'tet', 'ete', 'etest', 'eten', 'etet']) set.add(stem + e);
  }
  // Irregular past forms of every verb of the list (verstand, riss, brachte), not only of the base verbs.
  for (const row of [...Object.values(LEX_PAST), ...STRONG_VERBS.map((v) => v.praet)]) {
    const p = row.split('|')[0].split(' ')[0].toLowerCase();
    for (const e of ['', 'st', 'en', 'n', 't', 'est', 'et']) set.add(p + e);
  }
  for (const v of STRONG_VERBS) set.add(v.er.toLowerCase());
  return (FINITE = set);
}
const SUBJ = new Set('ich du er sie es wir ihr man das dies dieser diese dieses der die den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen meinem meiner dein deine deinen deinem sein seine seinen seinem ihre ihren ihrem unser unsere euer eure jemand niemand alle viele wer was mir mich dir dich uns euch ihm ihn'.split(' '));
const NOT_SUBJ = new Set('heute morgen gestern dann jetzt hier da dort und aber oder auch noch schon sehr oft immer nie bitte ja nein danke gut leider vielleicht gern gerne nicht'.split(' '));

/** Does the text look like a sentence? Returns a note when it does not. */
export function sentenceShape(text: string, minWords: number): string | null {
  const toks = text.replace(/[.,;:?!"„“«»()]/g, ' ').split(/\s+/).filter(Boolean);
  const distinct = new Set(toks.map((x) => x.toLowerCase()));
  if (distinct.size < minWords) return `写一句完整的话（至少 ${minWords} 个不同的词）`;
  const fin = finiteSet();
  {
    // imperative: «Mach das Fenster zu!» / «Kommen Sie bitte!» — the first word must be a verb form or stem. 1.0.95:
    // also without «!» («Nimm den Bus.»), and e → i imperatives (nimm, hilf, lies: du nimmst / hilfst / liest).
    const f = toks[0].toLowerCase();
    const duStem = f.length >= 3 && (fin.has(f + 'st') || fin.has(f + 't') || fin.has(f.replace(/e$/, '') + 'st'));
    if (/!\s*$/.test(text) ? fin.has(f) || fin.has(f + 'en') || fin.has(f + 'n') || fin.has(f.replace(/e$/, '') + 'en') || duStem : duStem || (toks[1]?.toLowerCase() === 'sie' && fin.has(f))) return null;
  }
  const vi = toks.findIndex((x) => fin.has(x.toLowerCase()));
  if (vi < 0) return '句子里要有一个变了位的动词（比如 ist / habe / kann / geht）';
  const subj = toks.some((x, i) => {
    if (i === vi) return false;
    const l = x.toLowerCase();
    if (SUBJ.has(l)) return true;
    return /^[A-ZÄÖÜ]/.test(x) && x !== x.toUpperCase() && !NOT_SUBJ.has(l) && !fin.has(l);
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
  const hints = checkJournal(text, [w]).filter((h) => h.kind === 'article' || h.kind === 'verb');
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
  const hints = checkJournal(text, used).filter((h) => h.kind === 'article' || h.kind === 'verb');
  return { ok: !hints.length, used, notes: hints.map((h) => h.text) };
}

/** 1.0.95: the share of a talk's words used (1 when it has none), which scales its gold. */
export function duelShare(used: number, targets: number): number {
  return targets > 0 ? Math.min(1, used / targets) : 1;
}
