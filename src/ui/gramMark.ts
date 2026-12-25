// 「语法 · kein / nicht」(1.0.122, Lucas 2026-12-25「加标记」): the small mark of a grammar question. It opens the grammar book at
// that entry; on the bonfire's page it opens the entry under the question.
import { bookEntryOfQuestion, type Question } from '../core/combat';
import { normalize } from '../core/grading';
import type { Word } from '../core/types';
import { CHAPTERS, entryById } from './rulesBook';

/** The grammar book page of a question and its short name. While the question is open the name must not hold the answer
 *  (「war、hatte」 for 「Ich ___ müde」): then it only says which chapter. */
export function gramMark(q: Question, w: Word | undefined, done = false): { page: string; zh: string } | null {
  const e = entryById(bookEntryOfQuestion(q, w) ?? undefined);
  if (!e) return null;
  const words = (x: string | undefined) => normalize(x ?? '').split(/[^a-z]+/).filter((y) => y.length > 2 || y === 'zu');
  const asked = words(`${q.prompt} ${q.focus}`);
  const answers = [q.answer, ...(q.alts ?? []), ...(q.gram?.alts ?? [])].flatMap(words);
  const tells = !done && words(e.tab).some((x) => !asked.includes(x) && answers.some((a) => a.slice(0, 3) === x.slice(0, 3) || (x === 'zu' && a.includes(x))));
  return { page: e.id, zh: tells ? CHAPTERS[e.ch - 1].title : e.tab };
}
