import { describe, expect, it } from 'vitest';
import { artKnown, autoPhase, genderSlip, phaseShown, setArtKnown, startBattle, typedArticle } from '../src/core/combat';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORD_BY_ID } from '../src/data/words';

const T0 = new Date('2026-12-03T10:00:00').getTime();

describe('1.0.26 认过的词自动选相', () => {
  const tee = WORD_BY_ID['tee']; // der Tee
  const stuhl = WORD_BY_ID['stuhl'];

  it('gender slips only on an article form that cannot belong to the noun', () => {
    expect(tee.art).toBe('der');
    expect(genderSlip(tee, 'das')).toBe(true);
    expect(genderSlip(tee, 'eine')).toBe(true);
    expect(genderSlip(tee, 'den')).toBe(false); // a case slip, not a gender one
    expect(genderSlip(tee, 'einem')).toBe(false);
    expect(genderSlip(tee, 'mein')).toBe(false); // not an article form we judge
  });

  it('reads the article in front of the noun, also past an adjective', () => {
    expect(typedArticle('der Tee', tee)).toBe('der');
    expect(typedArticle('Ich trinke einen Tee', tee)).toBe('einen');
    expect(typedArticle('einen heißen Tee', tee)).toBe('einen');
    expect(typedArticle('Tee', tee)).toBeUndefined();
  });

  it('old saves: written once = proven; a gender slip takes it back; proof can return', () => {
    const s = newGame('A', 'student', T0);
    expect(artKnown(s, tee)).toBe(false);
    s.words[tee.id] = { stage: 2, due: T0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 3, wrong: 0, write: 1 };
    expect(artKnown(s, tee)).toBe(true);
    setArtKnown(s, tee, false);
    expect(artKnown(s, tee)).toBe(false);
    setArtKnown(s, tee, true);
    expect(artKnown(s, tee)).toBe(true);
  });

  it('fills in the right stance on a proven noun only, and never twice', () => {
    const s = newGame('A', 'student', T0);
    s.level = 9;
    s.words[stuhl.id] = { stage: 2, due: T0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 3, wrong: 0, write: 1 };
    const b = startBattle(s, stuhl, makeRng(3));
    b.phase = undefined;
    b.phaseTaught = undefined;
    b.kind = 'shadow';
    expect(autoPhase(s, b)).toBe(true);
    expect(b.phase).toBe(phaseShown(b));
    expect(b.phaseAuto).toBe(true);
    expect(autoPhase(s, b)).toBe(false);
    const s2 = newGame('B', 'student', T0);
    s2.level = 9;
    const b2 = startBattle(s2, stuhl, makeRng(3));
    b2.phase = undefined;
    expect(autoPhase(s2, b2)).toBe(false);
  });
});

describe('1.0.26 篝火小结', () => {
  it('sums the stretch since the last rest, then starts a new one; nothing done → null', async () => {
    const { takeRestSummary, noteRestGram, noteRestMiss } = await import('../src/core/restSummary');
    const { todayLog } = await import('../src/core/state');
    const s = newGame('R', 'student', T0);
    expect(takeRestSummary(s)).toBeNull(); // first rest: nothing yet
    const log = todayLog(s);
    log.correct += 8;
    log.wrong += 2;
    log.newWords += 3;
    log.guiming += 1;
    noteRestGram(s, 'stance:acc', true);
    noteRestGram(s, 'stance:acc', false);
    noteRestGram(s, 'modal', true);
    noteRestMiss(s, 'tee');
    noteRestMiss(s, 'stuhl');
    noteRestMiss(s, 'tee');
    const r = takeRestSummary(s)!;
    expect(r.sinceRest).toBe(true);
    expect([r.correct, r.wrong, r.newWords, r.guiming]).toEqual([8, 2, 3, 1]);
    expect(r.gram[0]).toEqual({ label: '第四格冠词（den、einen…）', n: 2, ok: 1 });
    expect(r.gram[1].label).toContain('情态动词');
    expect(r.miss).toEqual(['tee', 'stuhl']);
    expect(takeRestSummary(s)).toBeNull(); // sat down again right away
  });

  it('an old save without a snapshot counts today', async () => {
    const { takeRestSummary } = await import('../src/core/restSummary');
    const { todayLog } = await import('../src/core/state');
    const s = newGame('R', 'student', T0);
    todayLog(s).correct += 5;
    const r = takeRestSummary(s)!;
    expect(r.sinceRest).toBe(false);
    expect(r.correct).toBe(5);
  });
});

describe('1.0.26 一场只选一次', () => {
  it('after a right pick of your own, a case change in the same fight fills the new form in', () => {
    const s = newGame('C', 'student', T0);
    s.level = 9;
    const b = startBattle(s, WORD_BY_ID['stuhl'], makeRng(5));
    b.phase = undefined;
    expect(autoPhase(s, b)).toBe(false); // not proven, not picked yet: the player picks
    b.phaseOwn = true; // their pick landed right
    expect(autoPhase(s, b)).toBe(true);
    expect(b.phase).toBe(phaseShown(b));
  });
});

describe('1.0.26 复习也复习相', () => {
  it('a review fight asks the pick once even on a proven word, then keeps it for the fight', () => {
    const s = newGame('D', 'student', T0);
    s.level = 9;
    s.words['stuhl'] = { stage: 2, due: T0, firstSeen: T0, lastSeen: T0, relapse: 0, correct: 3, wrong: 0, write: 1 };
    const b = startBattle(s, WORD_BY_ID['stuhl'], makeRng(7));
    b.phase = undefined;
    b.kind = 'due';
    expect(autoPhase(s, b)).toBe(false);
    b.phaseOwn = true;
    expect(autoPhase(s, b)).toBe(true);
  });
});
