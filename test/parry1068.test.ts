import { describe, expect, it } from 'vitest';
import { maxHp, newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORDS } from '../src/data/words';
import { makeQuestion, resolveTurn, startBattle } from '../src/core/combat';
import { applyWin } from '../src/core/outcomes';
import { CONFIG } from '../src/core/config';
import { RUN, runBonus, runEnd, runMult, runWin, runWins } from '../src/core/run';

const noun = () => WORDS.find((x) => x.art && x.pos === 'n' && !x.tutorial && !x.plOnly && x.lvl <= 12)!;

/** A plain fight at Lv12 with the monster's attack intent forced (turn-based). */
function fight(seed = 1) {
  const s = newGame('T', 'student');
  s.level = 12;
  s.hp = maxHp(s);
  const w = noun();
  const b = startBattle(s, w, makeRng(seed));
  b.phase = w.art as never;
  b.pluralMon = false;
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  b.monster.hp = b.monster.maxHp = 10_000; // never dies, so the monster always gets its action
  return { s, b };
}

describe('1.0.68 答对不挨打', () => {
  it('a right answer in a turn-based fight costs no HP and says the hit missed', () => {
    const { s, b } = fight();
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    const hp0 = s.hp;
    const r = resolveTurn(s, b, 'attack', q, q.answer ?? '', makeRng(3));
    expect(r.correct).toBe(true);
    expect(r.parried).toBe(true);
    expect(s.hp).toBe(hp0);
  });

  it('a wrong answer hits ×wrongMult of one plain action', () => {
    const { s, b } = fight();
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    const hp0 = s.hp;
    const r = resolveTurn(s, b, 'attack', q, 'zzzz', makeRng(3));
    expect(r.correct).toBe(false);
    const plain = b.monster.dmg;
    expect(hp0 - s.hp).toBeGreaterThanOrEqual(Math.round(plain * CONFIG.monster.wrongMult * 0.9));
    expect(hp0 - s.hp).toBeLessThanOrEqual(Math.round(plain * CONFIG.monster.wrongMult * 1.6)); // crit ×1.5 at most
  });

  it('the scripted Lv4 loss still lands on a right answer', () => {
    const s = newGame('T', 'student');
    s.level = 4;
    s.hp = maxHp(s);
    const w = noun();
    const b = startBattle(s, w, makeRng(1), { tutorial: 'loss' });
    b.intent = { ...b.intent, kind: 'attack', hits: 1 };
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    const hp0 = s.hp;
    resolveTurn(s, b, 'attack', q, q.answer ?? '', makeRng(3));
    expect(s.hp).toBeLessThan(hp0);
  });
});

describe('1.0.68 连斩', () => {
  it('grows +1% a win up to +20%, ends on a death or a rest', () => {
    const s = newGame('T', 'student');
    expect(runMult(s)).toBe(1);
    for (let i = 0; i < 5; i++) runWin(s);
    expect(runWins(s)).toBe(5);
    expect(runBonus(s)).toBeCloseTo(0.05);
    for (let i = 0; i < 30; i++) runWin(s);
    expect(runBonus(s)).toBe(RUN.cap);
    expect(runEnd(s)).toBe(35);
    expect(runWins(s)).toBe(0);
  });

  it('raises the XP and gold of a win', () => {
    const a = fight(5);
    const b2 = fight(5);
    for (let i = 0; i < 20; i++) runWin(b2.s);
    a.b.outcome = 'win';
    b2.b.outcome = 'win';
    const ra = applyWin(a.s, a.b, makeRng(9));
    const rb = applyWin(b2.s, b2.b, makeRng(9));
    expect(rb.gold).toBeGreaterThan(ra.gold);
    expect(rb.xp).toBeGreaterThan(ra.xp);
  });
});
