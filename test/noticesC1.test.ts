import { describe, expect, it } from 'vitest';
import { NOTICES } from '../src/data/grammar/notices';
import { isC1Notice, noticeFor } from '../src/core/gram/notice';
import { makeRng } from '../src/core/rng';

// 2026-12-09 (Lucas「13 区以后补完」): six plain notices / letters for each C1 region 17, 18, 20, by the map region.
describe('告示怪 / 信件怪 for the C1 regions', () => {
  it('17, 18 and 20 have six plain ones each, German questions with Chinese, answerable from the options', () => {
    for (const r of [17, 18, 20]) {
      const ns = NOTICES.filter((n) => n.region === r && isC1Notice(n));
      expect(ns.length, `region ${r}`).toBe(6);
      expect(ns.filter((n) => n.kind === 'notice').length).toBe(3);
      for (const n of ns) {
        expect(n.qs.length).toBe(3);
        for (const q of n.qs) {
          expect(q.qZh, `${n.id} ${q.q}`).toBeTruthy();
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size, `${n.id} ${q.q}`).toBe(3);
        }
      }
    }
  });

  it('they come only on their own map, also for a 归名 monster (clues-only draw), and not twice once read', () => {
    const rng = makeRng(5);
    // A C1 field monster is an old word: its own region is, say, 6. On map 18 it may carry an 18 notice or clue.
    for (let i = 0; i < 40; i++) {
      const n = noticeFor('r6a', rng, 6, {}, 18, true);
      expect(n?.region).toBe(18);
    }
    // On map 6 a C1 notice never comes.
    for (let i = 0; i < 40; i++) expect(noticeFor('r6a', rng, 6, {}, 6)?.region === 18).toBe(false);
    const done = Object.fromEntries(NOTICES.filter((x) => x.region === 18).map((x) => [x.id, 1]));
    expect(noticeFor('r6a', rng, 6, done, 18, true)).toBeNull();
  });
});
