// 一场里的出题顺序 (Lucas 2026-12-25; 游戏设计「总规则 · 一场里的出题顺序」). A fight keeps what it has asked and shown;
// a question comes next only when it keeps all four rules:
//   1 a word monster asks its own word and the grammar of its own sentences (gram/hook.ts gramOwn), nothing of another word;
//   2 what was answered right is not asked again: the same question, or the same form to write;
//   3 an answer that stands on the last result page is not asked next;
//   4 the next question is never easier: write the word → its other forms → sentences and grammar.
// With nothing new left, the right answer kills. test/askOrder.test.ts plays every kind of monster against the four;
// the exceptions kept on purpose are listed in the design doc (and at the top of that test).

import type { Battle, Question } from './combat';
import { normalize } from './grading';
import { slotCase, pluralSlot } from './cloze';
import type { Word } from './types';
import { hasArticleQuestion } from '../data/words';

/** 0 choose · 1 write the word · 2 another form of it · 3 a sentence, or the grammar of one of its sentences. */
export type Layer = 0 | 1 | 2 | 3;

export interface Asked {
  /** The same question has the same key. */
  k: string;
  /** The form it wants written: case and number of a noun, the letters of anything else. */
  f?: string;
  /** null: a special monster's own question, or a move the player chose. */
  lv: Layer | null;
  ok: boolean;
}

/** Text as the rules compare it. */
export const flat = (x: string | undefined): string => normalize(x ?? '').replace(/\s+/g, ' ').trim();

/** Which question this is, whatever order its options or blocks stand in. */
export function askKey(q: Question): string {
  const g = q.gram;
  if (g) return `gram|${g.sys}|${g.nq ?? flat(g.full ?? g.focus)}|${flat(g.answer)}`;
  if (q.echo) return `echo|${flat(q.echo.target)}`;
  if (q.type === 'saying') return 'saying';
  if (q.write === 'order') return `order|${flat(q.answer)}`;
  if (q.write === 'slot') return `slot|${q.slot?.pattern ?? ''}`;
  if (q.write === 'compose') return 'compose';
  if (q.type === 'sentence') return `whole|${flat(q.answer)}`;
  if (q.pat) return 'pat';
  if (q.type === 'conj') return `conj|${q.person ?? ''}`;
  if (q.type === 'cloze') return `${q.options ? 'pick' : 'gap'}|${flat(q.full)}|${flat(q.answer)}`;
  if (q.type === 'pickDe') return q.listen ? 'listenDe' : 'pickDe';
  if (q.scrambled) return 'scrambled';
  if (q.pool) return `skill|${q.pool}`;
  return q.type;
}

/** The form a noun's text shows: «den Raum» acc, «Räume» pl, «Raum» with no article sg. */
export function nounForm(w: Word, p: { before: string; blank: string; after: string }): string {
  const c = slotCase(w, p);
  const pl = !w.plOnly && pluralSlot(w, p);
  return `${pl ? 'pl' : 'sg'}${c ? `:${c}` : ''}`;
}

/** The form this question wants written, or undefined when it asks for something else (a choice, a whole sentence,
 *  grammar on other words). */
export function formOf(w: Word, q: Question): string | undefined {
  if (q.options || !q.answer || q.write || q.gram || q.echo || q.pat || q.combo || q.split) return undefined;
  if (q.type === 'plural') return 'pl:nom';
  if (q.type === 'conj') return flat(q.answer);
  if (q.type !== 'typed' && q.type !== 'cloze') return undefined;
  if (q.pron) return `pron:${flat(q.answer)}`;
  if (!hasArticleQuestion(w)) return flat(q.answer);
  const [before, after] = q.type === 'cloze' && q.focus.includes('___') ? q.focus.split('\n')[0].split('___') : ['', ''];
  return nounForm(w, { before, blank: q.answer, after: after ?? '' });
}

/** The forms written once this one is: any singular with its article has the bare noun in it. */
function covers(f: string): string[] {
  return f.startsWith('sg') ? [f, 'sg'] : f.startsWith('pl') ? [f, 'pl'] : [f];
}

/** Every form of its word written right in this fight. */
export function written(b: Battle): Set<string> {
  return new Set((b.asks ?? []).filter((a) => a.ok && a.f).flatMap((a) => covers(a.f!)));
}

/** The last answer of this fight, or undefined before the first one. */
export const lastAsk = (b: Battle): Asked | undefined => b.asks?.[b.asks.length - 1];

/** The easiest layer the next question may stand on: once the word is written only its other forms and sentences come,
 *  after a right sentence only sentences; a miss lets it go down one step (never back to the written word). */
export function floorOf(b: Battle): Layer {
  if (!b.wrote) return 0;
  const done = (b.asks ?? []).some((a) => a.ok && a.lv === 3);
  return done && lastAsk(b)?.ok ? 3 : 2;
}

/** Rules 2 and 3 for a question that would come next (rule 4 is the caller's: it asks for the layer it wants). */
export function mayAsk(b: Battle, q: Question): boolean {
  const asks = b.asks ?? [];
  const k = askKey(q);
  if (asks.some((a) => a.ok && a.k === k)) return false; // answered right in this fight
  const last = asks[asks.length - 1];
  if (last?.k === k) return false; // just answered wrong: another question comes in between
  const f = formOf(b.word, q);
  if (f && written(b).has(f)) return false;
  return !justGave(b, q);
}

/** The last result page still shows what this question wants: its whole sentence, or (after a right answer) its form.
 *  After a miss the same word in another sentence is the point, so a form alone doesn't count there. */
export function justGave(b: Battle, q: Question): boolean {
  const shown = b.justShown ?? [];
  if (!shown.length) return false;
  const full = flat(q.full ?? q.gram?.full ?? (q.write === 'order' || q.type === 'sentence' ? q.answer : undefined));
  if (full && shown.includes(full)) return true;
  if (!lastAsk(b)?.ok || q.options) return false;
  const a = formOf(b.word, q) ? flat(q.answer) : '';
  return !!a && shown.some((x) => ` ${x} `.includes(` ${a} `));
}

/** Text left on screen by an answered question, for justGave. */
export function shownBy(texts: Array<string | undefined>): string[] {
  return [...new Set(texts.map(flat).filter(Boolean))];
}
