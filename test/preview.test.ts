import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { WORDS } from '../src/data/words';
import { makeQuestion, meetDue, startBattle } from '../src/core/combat';
import { makeRng } from '../src/core/rng';
import { foldReviews, isPreviewed, previewedIds } from '../src/core/mobileReview';
import { pickPreview } from '../src/core/wordDrill';
import { SCENES } from '../src/data/world';

// 新词预习 (Lucas 2026-11-30): the phone previews the next words of the game; the game remembers them and a previewed
// word's first fight opens with the writing instead of the choice question.
const WRITE = new Set(['typed', 'cloze', 'conj', 'plural', 'sentence']);

describe('新词预习', () => {
  it('picks never-met words of the current region in route order, skipping previewed ones', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    const ids = pickPreview(s);
    expect(ids.length).toBe(10);
    expect(new Set(ids).size).toBe(10);
    const first = SCENES.filter((sc) => sc.type === 'field' && sc.region === 1).sort((a, b) => a.no - b.no)[0];
    expect(first.words).toContain(ids[0]);
    for (const id of ids) expect(s.words[id]).toBeUndefined();
    foldReviews(s, ids.map((id, i) => ({ id: i + 1, word: id, result: 'preview' as const, at: Date.now() })));
    expect(previewedIds(s).sort()).toEqual([...ids].sort());
    const more = pickPreview(s);
    expect(more.some((id) => ids.includes(id))).toBe(false);
  });

  it('a preview row changes no progress, never counts twice, and words already met are skipped', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    const [a, b] = pickPreview(s, 2);
    s.words[b] = { stage: 1, due: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 1, wrong: 0, read: 1 } as never;
    const xp = s.xp;
    const r = foldReviews(s, [
      { id: 1, word: a, result: 'preview', at: Date.now() },
      { id: 2, word: b, result: 'preview', at: Date.now() },
    ]);
    expect(r.previewed).toBe(1);
    expect(r.applied).toBe(0);
    expect(r.skipped).toBe(1);
    expect(s.xp).toBe(xp);
    expect(s.words[a]).toBeUndefined();
    expect(isPreviewed(s, a)).toBe(true);
    expect(isPreviewed(s, b)).toBe(false);
    expect(foldReviews(s, [{ id: 1, word: a, result: 'preview', at: Date.now() }]).previewed).toBe(0);
  });

  it("a previewed word's first fight opens with the writing (no page: the phone had it)", () => {
    const words = WORDS.filter((w) => (w.region ?? 99) <= 3 && !w.tutorial && w.pos !== 'phr').slice(0, 60);
    let n = 0;
    for (const w of words) {
      const s = newGame('T', 'student');
      s.level = 4;
      s.flags.previewed = w.id;
      const b = startBattle(s, w, makeRng(3));
      if (b.kind !== 'new' || b.elite || b.pluralMon || b.phrase || b.saying || b.artCtx) continue;
      b.directOffer = false;
      if (b.phase === undefined) b.phase = (w.art as never) ?? undefined;
      const q0 = makeQuestion(s, b, 'attack', makeRng(4));
      expect(WRITE.has(q0.type), `${w.de}: ${q0.type}`).toBe(true);
      expect(meetDue(s, b)).toBe(false);
      expect(q0.firstWrite).toBe(true);
      expect(q0.prompt).toContain('预习');
      n++;
    }
    expect(n).toBeGreaterThan(20);
  });
});
