// 告示怪 / 信件怪 (15 级): now and then a monster of a field carries its scene's notice or letter. The text is shown
// above every question, and its attack questions ask what the text says (choice). Damage as usual.

import { shuffle, type Rng } from '../rng';
import { articleNotice } from './articleB2';
import { ARTICLES, NOTICES, type Notice } from '../../data/grammar/notices';
import type { GramTask } from './task';

export const NOTICE_CFG = { from: 15, chance: 0.12, articleFrom: 81, articleChance: 0.08 };

/** A plain C1 notice or letter (not a clue): it belongs to a map region from 17 on. */
export function isC1Notice(n: Notice): boolean {
  return !n.goal && !n.zone && n.region !== undefined && n.region >= 17;
}

export function noticeFor(zone: string, rng: Rng, region?: number, done: Record<string, number> = {}, mapRegion?: number, onlyClues = false): Notice | null {
  // 1.0.35 (Lucas 2026-12-03 选 1): a notice answered all right once doesn't come back; one missed comes again.
  // 线索 of regions 4–20 (用德语解决问题 铺开, 2026-12-09) go by the map region you stand in (their goal is there), not by
  // the word's region: C1 regions have no words of their own, and a clue must never come up away from its map.
  const ns = NOTICES.filter((n) => {
    if (done[n.id]) return false;
    if (n.goal && n.region !== undefined && !n.zone) return mapRegion !== undefined && n.region === mapRegion;
    // C1 notices and letters (17, 18, 20; 2026-12-09) go by the map region like the clues: C1 regions have no words
    // of their own, so their 归名 monsters may carry them too.
    if (isC1Notice(n)) return mapRegion !== undefined && n.region === mapRegion;
    if (onlyClues) return false;
    return n.zone === zone || (region !== undefined && n.region === region);
  });
  return ns.length ? ns[Math.floor(rng() * ns.length)] : null;
}

export function noticeById(id: string): Notice | undefined {
  return NOTICES.find((n) => n.id === id) ?? ARTICLES.find((n) => n.id === id) ?? articleNotice(id);
}

/** 文章群怪 (81): an article for a pack (each member asks from its own starting question). */
export function articleFor(rng: Rng): Notice | null {
  return ARTICLES.length ? ARTICLES[Math.floor(rng() * ARTICLES.length)] : null;
}

export const KIND_ZH = { notice: '告示怪', letter: '信件怪', article: '文章群怪' } as const;

/** Question `i` (cycling) of a notice. */
export function noticeTask(n: Notice, i: number, rng: Rng): GramTask {
  const nq = i % n.qs.length;
  const q = n.qs[nq];
  return {
    sys: 'notice',
    nq,
    prompt: `${KIND_ZH[n.kind]}：读上面的${n.kind === 'letter' ? '信' : n.kind === 'article' ? '文章' : '告示'}，回答 · ${q.q}`,
    focus: n.title,
    answer: q.answer,
    options: shuffle(rng, q.options),
    tier: 0,
    rule: q.qZh ? `题目意思：${q.qZh}${/[。？！?!]$/.test(q.qZh) ? '' : '。'}答案就在文章里，再读一遍找找看。` : '答案就在文字里，再读一遍找找看。',
    passage: n.text,
  };
}
