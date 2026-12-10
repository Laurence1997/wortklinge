// 三角度体检 12 条 (12-10), PR B: 5 挑战怪 3%, 8 自动天赋, 10 抽查按词频, 11 定级抽查形式错记语法.
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { challengeShare, CHALLENGE_CFG } from '../src/core/challenge';
import { autoTalents, learned, respecCost, respec, spent, talentPoints } from '../src/core/classes';
import { bandOf, placedPick } from '../src/core/placement';
import { answerReview, type Question } from '../src/core/combat';
import { WORDS } from '../src/data/words';

const T0 = new Date('2026-12-10T12:00:00').getTime();
function game(level = 1): GameState {
  const s = newGame('T', 'student', T0);
  s.timeOffset = T0 - Date.now();
  s.level = level;
  return s;
}

describe('三角度体检 PR B', () => {
  it('5: weak recent first writes → 3% challenge monsters', () => {
    const s = game(10);
    s.challenge = { recent: Array(20).fill(0).map((_, i) => (i < 10 ? 1 : 0)) };
    expect(challengeShare(s)).toBe(CHALLENGE_CFG.low.share);
    s.challenge = { recent: Array(20).fill(0).map((_, i) => (i < 13 ? 1 : 0)) };
    expect(challengeShare(s)).toBe(CHALLENGE_CFG.base);
  });

  it('8: auto talents spend every point, life first, and give one free respec', () => {
    const s = game(61);
    s.gold = 0;
    const n = autoTalents(s);
    expect(n).toBe(talentPoints(s));
    expect(spent(s)).toBe(talentPoints(s));
    expect(learned(s, 'houpi')).toBe(3);
    s.flags.freeRespec = true;
    expect(respecCost(s)).toBe(0);
    expect(respec(s)).toBe(true);
    expect(spent(s)).toBe(0);
    expect(s.flags.freeRespec).toBeUndefined();
  });

  it('10: spot checks pick among the most common 推定会 words', () => {
    const s = game(30);
    const ws = WORDS.filter((w) => w.rank && w.pos !== 'phr').slice(0, 60);
    for (const w of ws) s.words[w.id] = { stage: 1, due: T0, firstSeen: T0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
    const id = placedPick(s, makeRng(3));
    expect(id).toBeTruthy();
    const w = WORDS.find((x) => x.id === id)!;
    const top3 = ws.filter((x) => bandOf(x) === bandOf(w)).map((x) => x.rank!).sort((a, b) => a - b).slice(0, 3);
    expect(top3).toContain(w.rank!);
  });

  it('11: a shaky spot check still confirms the word and notes the grammar entry wrong', () => {
    const s = game(30);
    const w = WORDS.find((x) => x.pos === 'v' && x.rank)!;
    s.words[w.id] = { stage: 1, due: T0, firstSeen: T0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0, placed: true } as never;
    const r = answerReview(s, { type: 'cloze', review: w.id } as Question, true, 'shaky', 'modal');
    expect(r?.placed).toBe(true);
    expect(s.words[w.id].retired).toBeTruthy();
    expect(s.gram?.book?.modal).toEqual([0, 1]);
  });
});
