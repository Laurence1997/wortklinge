import { describe, expect, it } from 'vitest';
import { NOTICES } from '../src/data/grammar/notices';
import { noticeFor } from '../src/core/gram/notice';
import { makeRng } from '../src/core/rng';

// 1.0.36 (Lucas 2026-12-03「补吧」, 做成阅读): three extra notices / letters for every region 1–12.
describe('告示怪 / 信件怪 for regions 1–12', () => {
  it('every region 1–12 has at least three of its own, each question answerable from its options', () => {
    for (let r = 1; r <= 12; r++) {
      const ns = NOTICES.filter((n) => n.region === r);
      expect(ns.length, `region ${r}`).toBeGreaterThanOrEqual(3);
      for (const n of ns) {
        expect(n.text.length).toBeGreaterThan(20);
        for (const q of n.qs) {
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size, `${n.id} ${q.q}`).toBe(3);
        }
      }
    }
  });

  it('noticeFor picks a region notice and skips the ones already done', () => {
    const rng = makeRng(3);
    const n = noticeFor('r5a', rng, 5);
    expect(n?.region === 5 || n?.zone === 'r5a').toBe(true);
    const done = Object.fromEntries(NOTICES.filter((x) => x.region === 5).map((x) => [x.id, 1]));
    expect(noticeFor('r5a', rng, 5, done)).toBeNull();
  });
});
