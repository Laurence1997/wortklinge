// 手机复习页 ↔ 游戏 (游戏设计 三「手机复习页」): rows in public.review_log (migration 0008). The phone only inserts;
// the game only reads (and folds them into the save, src/core/mobileReview.ts). Nobody updates or deletes here.

import { cloud, limit, sb } from './cloud';
import type { ReviewEvent, ReviewResult } from '../core/mobileReview';

interface Row {
  id: number;
  word: string;
  result: ReviewResult;
  at: string;
}

const toEvent = (r: Row): ReviewEvent => ({ id: Number(r.id), word: r.word, result: r.result, at: Date.parse(r.at) });

/** All rows after `seq`, oldest first. null = could not read (offline, table missing): try again later. The server gives
 *  at most 1000 at a time, so it is read page by page: the phone's newest answers are the last rows (1.0.107). */
export async function reviewsSince(seq: number, page = 1000): Promise<ReviewEvent[] | null> {
  const id = cloud.session?.user.id;
  if (!id) return null;
  const all: ReviewEvent[] = [];
  try {
    for (let from = seq; ; from = all[all.length - 1].id) {
      // Given up after 10 s: Wi-Fi without internet answers nothing at all, and this would wait for minutes.
      const { data, error } = await sb.from('review_log').select('id, word, result, at').eq('user_id', id).gt('id', from).order('id').limit(page).abortSignal(limit(10_000));
      if (error) return null;
      all.push(...(data as Row[]).map(toEvent));
      if ((data as Row[]).length < page) return all;
    }
  } catch {
    return null;
  }
}

/** The answers given from `at` on that the server has, also those the computer has folded already (1.0.113). null =
 *  could not read. */
export async function answersFrom(at: number): Promise<ReviewEvent[] | null> {
  const id = cloud.session?.user.id;
  if (!id) return null;
  try {
    const { data, error } = await sb.from('review_log').select('id, word, result, at').eq('user_id', id).gte('at', new Date(at).toISOString()).order('id', { ascending: false }).limit(1000).abortSignal(limit(10_000));
    return error ? null : (data as Row[]).map(toEvent);
  } catch {
    return null;
  }
}

/** One answer from the phone. Returns the row id, null when it could not be written (the phone queues it), or
 *  'rejected' when the server refused the row itself (e.g. a 'preview' row before the table allowed it): dropping it
 *  keeps the rows behind it moving. */
export async function addReview(word: string, result: ReviewResult, at: number): Promise<number | null | 'rejected'> {
  const id = cloud.session?.user.id;
  if (!id) return null;
  try {
    // Given up after 15 s (1.0.113): one left hanging in a dead network would hold up all the answers behind it.
    const { data, error } = await sb.from('review_log').insert({ user_id: id, word, result, at: new Date(at).toISOString() }).select('id').abortSignal(limit(15_000)).single();
    if (error) return error.code === '23514' ? 'rejected' : null;
    return Number((data as { id: number }).id);
  } catch {
    return null;
  }
}
