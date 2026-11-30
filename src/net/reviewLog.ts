// 手机复习页 ↔ 游戏 (游戏设计 三「手机复习页」): rows in public.review_log (migration 0008). The phone only inserts;
// the game only reads (and folds them into the save, src/core/mobileReview.ts). Nobody updates or deletes here.

import { cloud, sb } from './cloud';
import type { ReviewEvent, ReviewResult } from '../core/mobileReview';

interface Row {
  id: number;
  word: string;
  result: ReviewResult;
  at: string;
}

const toEvent = (r: Row): ReviewEvent => ({ id: Number(r.id), word: r.word, result: r.result, at: Date.parse(r.at) });

/** Rows after `seq`, oldest first. null = could not read (offline, table missing): try again later. */
export async function reviewsSince(seq: number, limit = 1000): Promise<ReviewEvent[] | null> {
  const id = cloud.session?.user.id;
  if (!id) return null;
  try {
    const { data, error } = await sb.from('review_log').select('id, word, result, at').eq('user_id', id).gt('id', seq).order('id').limit(limit);
    if (error) return null;
    return (data as Row[]).map(toEvent);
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
    const { data, error } = await sb.from('review_log').insert({ user_id: id, word, result, at: new Date(at).toISOString() }).select('id').single();
    if (error) return error.code === '23514' ? 'rejected' : null;
    return Number((data as { id: number }).id);
  } catch {
    return null;
  }
}
