// Every battle question answered with a whole German sentence is read the same way (游戏设计 六「终结技写句子」, 1.0.115):
// the finisher's sentence from the Chinese, the older ones on a frame (Ich möchte einen Tee.), 连句, the whole example of
// a 句型怪, C1's. The battle screen reads the answer before the turn: what the rules leave open goes to the AI once, or
// is laid beside ours for the player to decide; the turn then only takes the result.

import type { Question } from './combat';
import { sentencesWithZh } from './cloze';
import { synonymsOf } from './dedef';
import { normalize } from './grading';
import { usesWord } from './journal';
import { readSentence, usesConj, type Reading } from './readSentence';
import { gradePatSentence } from './satzmuster';
import { gradeSentence } from './sentence';
import type { Word } from './types';
import { gradeLink, linkWays, ownOrder } from './writing';
import { fullForm } from '../data/words';

export interface ReadResult {
  /** mine: the rules could not tell, the player said it is right as well. */
  as: 'right' | 'near' | 'mine' | 'wrong';
  notes: string[];
  /** near: the sentence without its slips. */
  fix?: string;
}

export const isWritten = (q: Question): boolean => q.type === 'sentence' && !!(q.whole || q.link || q.pattern || q.patKeys);

/** 近义容错: the word asked for is missing and a near-synonym stands there; the question stays open, as for a single word. */
export const synonymIn = (q: Question, w: Word, input: string): boolean => isWritten(q) && !usesWord(input, w) && synonymsOf(w).some((x) => usesWord(input, x));

/** What a text of the player's own (97) still lacks. Said before it is read, so nothing is lost. */
export function unfinished(q: Question, w: Word, input: string): string {
  if (!q.prompt97 || !input.trim()) return '';
  const { link } = q.prompt97;
  if (normalize(input).split(/\s+/).filter(Boolean).length < (link ? 8 : 3)) return link ? '再写长一点：两三句话' : '要写一整句';
  if (!usesWord(input, w)) return '还没用上它的词';
  return link && !usesConj(input, link) ? `还没用上 ${link}` : '';
}

const same = (a: string, b: string) => normalize(a).replace(/\s+/g, ' ').trim() === normalize(b).replace(/\s+/g, ' ').trim();

export function readAnswer(q: Question, w: Word, input: string): Reading {
  const answer = q.answer!, zh = q.whole?.zh ?? q.link?.zh ?? q.zhHidden ?? q.focus;
  if (q.link) {
    if (gradeLink(input, q.link)) return { read: 'right', notes: ownOrder(input, answer) ? [] : ['这样连也对'] };
    return readSentence(input, { answer, zh, conj: q.link.conj, alts: linkWays(q.link) });
  }
  if (q.patKeys) {
    const r = readSentence(input, { answer, zh });
    if (r.read === 'right' || r.read === 'near' || gradePatSentence(input, q.patKeys, answer).ok) return r;
    return { read: 'wrong', notes: [`关键词要齐全、按顺序：${q.patKeys.join(' … ')}`] };
  }
  if (q.undWord) {
    const r = readSentence(input, { answer, zh, w, conj: 'und' });
    return r.read === 'wrong' || usesWord(input, q.undWord) ? r : { read: 'wrong', notes: [`要用 und 连起两只怪：还差 ${fullForm(q.undWord)}`] };
  }
  if (q.pattern) {
    const v = gradeSentence(input, w, q.pattern);
    if (v.ok) return { read: 'right', notes: v.notes };
    const r = readSentence(input, { answer, zh, w });
    return r.read === 'wrong' && v.notes.length ? { ...r, notes: v.notes } : r;
  }
  const { conj, front } = q.whole!;
  return readSentence(input, { answer, zh, w, conj, front, alts: sentencesWithZh(zh).filter((x) => usesWord(x, w)) });
}

/** A reading as the turn takes it. An open one that nobody settled counts as wrong. */
export function settled(r: Reading): ReadResult {
  return { as: r.read === 'ask' ? 'wrong' : r.read, notes: r.notes, fix: r.fix };
}

/** The player's own word on an open one (我的也对 / 我写错了); a slip the rules are sure of stays one. */
export function byPlayer(r: Reading, right: boolean): ReadResult {
  return { as: !right ? 'wrong' : r.notes.length ? 'near' : 'mine', notes: r.notes };
}

/** What the AI is told; the server cuts it at 200 letters, so our own sentence comes last. */
export function aiTask(q: Partial<Pick<Question, 'whole' | 'link' | 'zhHidden' | 'focus' | 'answer'>>): string {
  const must = q.whole?.conj ?? q.link?.conj;
  const zh = q.whole?.zh ?? q.link?.zh ?? q.zhHidden ?? q.focus;
  return `译成德语：「${zh}」。意思相同、德语正确就算对，不必和参考一样；意思不同时 why 以「意思不对」开头。${must ? `要用 ${must}。` : ''}参考：${q.answer}`.slice(0, 200);
}

export interface AiSays {
  ok: boolean;
  errors: Array<{ bad: string; fix: string; why: string }>;
  better?: string;
}
/** What the AI's answer makes of a sentence the rules left open: right, up to two slips (with its corrected sentence),
 *  or wrong when it means something else. */
export function byAi(a: AiSays, open: Reading): ReadResult {
  const said = a.errors.map((x) => (x.bad && x.fix ? `「${x.bad}」→「${x.fix}」：${x.why}` : x.why)).filter(Boolean);
  if (a.ok) return open.notes.length ? { as: 'near', notes: open.notes, fix: a.better || undefined } : { as: 'right', notes: [] };
  const meaning = a.errors.some((x) => /意思不|没有?(译|翻译|表达|写出)|漏(译|了)|没有?完成|没有?用上/.test(x.why));
  return meaning || said.length > 2 || !a.better ? { as: 'wrong', notes: said } : { as: 'near', notes: said, fix: a.better };
}

/** The lines under an answered sentence. */
export function readNotes(r: ReadResult, input: string, answer: string): string[] {
  if (r.as === 'wrong') return [...r.notes, `正确答案：${answer}`];
  const ours = same(input, answer) || same(r.fix ?? '', answer) ? [] : [`原句：${answer}`];
  return [...r.notes, ...ours];
}
