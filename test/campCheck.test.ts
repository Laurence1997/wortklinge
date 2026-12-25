import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { formHint, gramQuestion, makeQuestion, resolveTurn, startBattle } from '../src/core/combat';
import { answerCamp, campBadge, campPending, CAMP, campTotal, startCamp } from '../src/core/campCheck';
import { GRAM_LV } from '../src/core/gram/hook';
import { ownRewrites } from '../src/core/gram/ownRewrite';
import { RW_KINDS, rwKindOf } from '../src/core/gram/rewrite';
import type { GramSys } from '../src/core/gram/task';
import { bandOf, isPlaced, PLACE, placeWords } from '../src/core/placement';
import { EXAMPLES } from '../src/core/cloze';
import { WORDS, WORD_BY_ID } from '../src/data/words';

const T0 = Date.now();

describe('篝火抽查和复习 (1.0.13)', () => {
  it('the hint names word class, form and first letter, not the dictionary form', () => {
    const w = WORDS.find((x) => x.de === 'beisteuern');
    if (w) {
      const h = formHint(w, 'steuerte');
      expect(h).toContain('过去式');
      expect(h).toContain('首字母 s');
      expect(h).not.toContain('beisteuern');
    }
    const n = WORDS.find((x) => x.art && x.de === 'Tisch')!;
    expect(formHint(n, 'den Tisch')).toContain('名词');
    const geh = WORDS.find((x) => x.de === 'gehen')!;
    expect(formHint(geh, 'geht')).toContain('现在时');
    expect(formHint(geh, 'gegangen')).toContain('Partizip');
  });

  it('fights never ask another word; due reviews and 推定会 wait at the bonfire, due first', () => {
    const s = newGame('T', 'student', T0);
    s.level = 30;
    s.hp = 999;
    const due = WORDS.filter((x) => x.art && EXAMPLES[x.id]?.length).slice(0, 3);
    for (const d of due) s.words[d.id] = { stage: 3, due: T0 - 1000, ivl: 86400000, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2 } as never;
    const placed = placeWords().filter((x) => x.lvl <= 6 && !due.includes(x)).slice(0, 30);
    for (const p of placed) s.words[p.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
    const other = WORDS.find((x) => x.art && !s.words[x.id])!;
    const b = startBattle(s, other, makeRng(1));
    b.turn = 3;
    for (let i = 0; i < 8; i++) expect(makeQuestion(s, b, 'attack', makeRng(i)).review).toBeUndefined();
    expect(campBadge(s)).toBe(3 + CAMP.round);
    const run = startCamp(s, makeRng(1))!;
    expect(run.ids.length).toBe(CAMP.round);
    expect(run.ids.slice(0, 3).sort()).toEqual(due.map((d) => d.id).sort());
    const xp0 = s.xp;
    answerCamp(s, run, run.q!.answer!, makeRng(2));
    expect(run.last!.ok).toBe(true);
    expect(s.xp).toBeGreaterThan(xp0);
    answerCamp(s, run, 'xyz', makeRng(3));
    expect(run.last!.ok).toBe(false);
    expect(run.at).toBe(2);
  });

  it('a band sampled enough with few mistakes is confirmed as a whole', () => {
    const s = newGame('T', 'student', T0);
    s.level = 40;
    const band = placeWords().filter((x) => bandOf(x) === 0 && EXAMPLES[x.id]?.length);
    for (const p of band) s.words[p.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
    let guard = 0;
    while (band.some((x) => isPlaced(s.words[x.id])) && guard++ < 40) {
      const run = startCamp(s, makeRng(guard))!;
      while (run.q) answerCamp(s, run, run.q.answer!, makeRng(guard));
    }
    expect(band.every((x) => !isPlaced(s.words[x.id]) && s.words[x.id].retired && s.words[x.id].sure)).toBe(true);
    expect(s.placement!.checks['0'].n).toBeLessThanOrEqual(PLACE.confirmAfter + CAMP.round);
    void WORD_BY_ID;
  });
});

describe('语法补考 (1.0.122)', () => {
  /** A level-45 player who knows most words of regions 1–5 and has answered `seq` grammar questions; the rewrites came just now. */
  const player = (seq: number, stat: Record<string, [number, number, number]> = {}, rw = Object.fromEntries(RW_KINDS.map((k) => [k, seq]))) => {
    const s = newGame('T', 'student', T0);
    s.level = 45;
    for (const w of WORDS) if ((w.region ?? 1) <= 5 && w.pos !== 'phr' && !w.digit) s.words[w.id] = { stage: 3, due: 9e15, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never;
    s.gram = { seq, stat, rw };
    return s;
  };

  it('waits until fights have asked grammar for a while, then ends a round with at most three, never asked first', () => {
    expect(campBadge(player(CAMP.gramAfter - 1))).toBe(0);
    const s = player(500, { kein: [9, 10, 495], datPron: [4, 5, 100] });
    expect(campBadge(s)).toBe(CAMP.grams);
    const run = startCamp(s, makeRng(1))!;
    expect(run.ids).toEqual([]);
    expect(run.grams.length).toBe(CAMP.grams);
    expect(campTotal(run)).toBe(CAMP.grams);
    expect(new Set(run.grams.map((q) => q.gram!.sys)).size).toBe(CAMP.grams);
    for (const q of run.grams) {
      expect(['kein', 'datPron']).not.toContain(q.gram!.sys); // the one just asked, and the one asked before
      expect(GRAM_LV[q.gram!.sys as GramSys]!).toBeLessThanOrEqual(45 - CAMP.gramLevels);
      expect(s.words[q.word!.id]).toBeDefined(); // a word you have met
    }
  });

  it('due words come first; an answer counts on the grammar, pays like a word and touches no word', () => {
    const s = player(500);
    const due = WORDS.find((x) => x.art && EXAMPLES[x.id]?.length)!;
    s.words[due.id] = { stage: 3, due: T0 - 1000, ivl: 86400000, ctx: 0, firstSeen: 0, lastSeen: 0, relapse: 0, correct: 3, wrong: 0 } as never;
    const run = startCamp(s, makeRng(2))!;
    expect(run.q!.review).toBe(due.id);
    answerCamp(s, run, run.q!.answer!, makeRng(3));
    const q = run.q!;
    expect(q.gram).toBeDefined();
    const words = JSON.stringify(s.words);
    const xp = s.xp;
    answerCamp(s, run, q.answer!, makeRng(4));
    expect(run.last!.ok).toBe(true);
    expect(run.last!.review).toBeUndefined();
    expect(s.gram!.stat![q.gram!.sys]).toEqual([1, 1, 501]);
    expect(s.xp).toBeGreaterThan(xp);
    expect(JSON.stringify(s.words)).toBe(words);
    const q2 = run.q!;
    answerCamp(s, run, 'xyz', makeRng(5));
    expect(run.last!.ok).toBe(false);
    expect(s.gram!.stat![q2.gram!.sys]).toEqual([0, 1, 502]);
  });

  it('what was asked is done for the day: other grammar next, and after nine the 「!」 goes out', () => {
    const s = player(500);
    const asked: string[] = [];
    for (let i = 0; i < 3; i++) {
      const run = startCamp(s, makeRng(i))!;
      while (run.q) (asked.push(run.q.gram!.sys), answerCamp(s, run, run.q.answer!, makeRng(i)));
    }
    expect(asked.length).toBe(CAMP.gramsDay);
    expect(new Set(asked).size).toBe(CAMP.gramsDay);
    expect(campPending(s).gram).toBe(0);
    s.timeOffset = 24 * 3600_000;
    expect(campPending(s).gram).toBe(CAMP.grams);
  });

  it('改写题: a kind that has not come for a while is the last question of a round, a whole sentence of a word you have met', () => {
    const s = player(500, {}, {});
    expect(campBadge(s)).toBe(CAMP.grams);
    // Level 45: 放句首, 情态动词, 完成时, weil. One a round, the longest unseen first; then none for a while.
    const kinds: string[] = [];
    for (let i = 0; i < 3; i++) {
      s.timeOffset = i * 24 * 3600_000;
      const run = startCamp(s, makeRng(i))!;
      expect(run.grams.map((q) => q.gram!.sys === 'rewrite')).toEqual([false, false, true]);
      const last = run.grams[2];
      expect(last.prompt).toMatch(/^改写：/);
      expect(last.word && s.words[last.word.id]).toBeTruthy();
      kinds.push(rwKindOf(last.gram!));
      while (run.q) answerCamp(s, run, run.q.answer!, makeRng(i));
      expect(run.wrong).toBe(0);
      expect(s.gram!.stat!.rewrite).toBeUndefined(); // no line of its own in 学习记录
    }
    expect(new Set(kinds).size).toBe(3);
    s.gram!.rw = Object.fromEntries(RW_KINDS.map((k) => [k, s.gram!.seq!]));
    for (let i = 0; i < 6; i++) expect(startCamp(s, makeRng(i))!.grams.some((q) => q.gram!.sys === 'rewrite')).toBe(false);
  });

  it('被动, 关系从句 and 名词式 come too, hand-written when no word you have met has one', () => {
    const s = player(500, {}, Object.fromEntries(RW_KINDS.map((k) => [k, 500])));
    s.level = 150;
    for (const k of ['passive', 'relative', 'nominal'] as const) {
      s.gram!.rw![k] = 1;
      const run = startCamp(s, makeRng(7))!;
      const q = run.grams[run.grams.length - 1];
      expect(rwKindOf(q.gram!)).toBe(k);
      expect(q.prompt).toMatch(/^改写：/);
      s.gram!.rw![k] = 500;
    }
  });

  it('a 改写怪 counts as well: what it has just asked does not come at the bonfire', () => {
    const s = player(500, {}, {});
    const w = WORDS.find((x) => x.art && (x.region ?? 1) <= 5 && s.words[x.id] && ownRewrites(x).has('front'))!;
    const b = startBattle(s, w, makeRng(1), { plain: true });
    const task = ownRewrites(w).get('front')![0];
    resolveTurn(s, b, 'attack', gramQuestion(task), task.answer, makeRng(1));
    expect(s.gram!.rw).toEqual({ front: 500 });
  });
});

