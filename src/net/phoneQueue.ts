// 手机答题的待传队列 (手机复习页 /m): every answer waits on the phone until review_log has it. The page keeps the list
// in localStorage and answers go on while an upload runs, so after each upload the list is read again and only the
// answer just sent comes off (1.0.107; before, the list as it was before the upload went back, and answers given
// meanwhile were lost).

import type { ReviewResult } from '../core/mobileReview';

export interface Pending {
  word: string;
  result: ReviewResult;
  at: number;
}

export interface QueueStore {
  read: () => Pending[];
  write: (q: Pending[]) => void;
}

const same = (a: Pending, b: Pending) => a.at === b.at && a.word === b.word && a.result === b.result;

/** The server writes an answer from the future down at its own time (SQL 0015), so one from a phone whose clock runs a
 *  little ahead comes back that much older. */
export const AHEAD = 60_000;
/** The list without the answers the server has: an upload can arrive although its reply got lost on the way (1.0.113). */
export function notArrived(q: Pending[], rows: Pending[]): Pending[] {
  return q.filter((p) => !rows.some((r) => r.word === p.word && r.result === p.result && r.at <= p.at && p.at - r.at < AHEAD));
}

/** The list without this one answer (its first copy only). */
export function without(q: Pending[], sent: Pending): Pending[] {
  const i = q.findIndex((p) => same(p, sent));
  return i < 0 ? q : [...q.slice(0, i), ...q.slice(i + 1)];
}

/** Uploads the answers oldest first, also those given while it runs. `send` returns null when there is no network: the
 *  rest stays for the next try. Anything else (a row id, or 'rejected' by the server) takes the answer off the list.
 *  Returns how many came off. */
export async function sendQueue(store: QueueStore, send: (p: Pending) => Promise<number | null | 'rejected'>): Promise<number> {
  let sent = 0;
  for (let head = store.read()[0]; head; head = store.read()[0]) {
    if ((await send(head)) === null) break;
    const left = without(store.read(), head);
    store.write(left);
    sent++;
    if (store.read().length > left.length) break; // the phone would not save the shorter list: don't send it again and again
  }
  return sent;
}
