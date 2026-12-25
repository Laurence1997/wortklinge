import { describe, expect, it } from 'vitest';
import { maxHp, newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORDS } from '../src/data/words';
import { makeQuestion, resolveTurn, startBattle, type Battle, type LogLine } from '../src/core/combat';
import { applyLoss, applyWin } from '../src/core/outcomes';
import { articlesOf } from '../src/core/bothRight';
import { cap, count } from '../src/core/items';
import { eliteBeaten, rhythmDue } from '../src/core/elite';
import {
  BOONS, BOON_IDS, boonBlocks, boonHurt, boonName, boonProgress, boonsOnAnswer, boonsOnWin, boonsOpen, boonText, clearBoons, gearReady,
  heldBoons, HOLD, huntKinds, HUNT_RUN, isKind, MAX_LV, pushedOut, returnBoons, rollOffer, skipBoons, skipGold, takeBoon, XP_CAP, type Boon, type BoonId,
} from '../src/core/boons';

// 游戏设计「精英三选一：这一趟的强化」(Lucas 2026-12-25 选 1, 1.0.119).

const noun = (art: 'der' | 'die' | 'das') => WORDS.find((w) => w.pos === 'n' && !w.tutorial && !w.plOnly && w.family !== 'truhe' && w.lvl <= 12 && w.art === art && articlesOf(w).length === 1)!;
const verb = WORDS.find((w) => w.pos === 'v' && !w.tutorial && w.lvl <= 12)!;

function game(level = 12, ...held: Boon[]): GameState {
  const s = newGame('T', 'student');
  s.level = level;
  s.hp = maxHp(s);
  if (held.length) s.trip = { held };
  return s;
}

const won = (b: Battle): Battle => Object.assign(b, { outcome: 'win' });

/** A field fight of the trip (the controller marks it so). */
function field(s: GameState, w = noun('der'), seed = 1): Battle {
  const b = startBattle(s, w, makeRng(seed));
  b.pluralMon = false;
  b.phase = w.art as never;
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  b.trip = true;
  return b;
}

/** The same, never dying, so the monster always gets its action. */
function dummy(s: GameState): Battle {
  const b = field(s);
  b.monster.hp = b.monster.maxHp = 100_000;
  return b;
}

const log: LogLine[] = [];
const right = { ok: true, written: true };
const win = (s: GameState, b: Battle) => ((b.outcome = 'win'), boonsOnWin(s, b, makeRng(5)));
const held = (s: GameState, id: BoonId) => heldBoons(s).find((x) => x.id === id);

describe('强化: the pick', () => {
  it('three different ones, at most two of a kind, at most one 专打', () => {
    for (let i = 0; i < 200; i++) {
      const o = rollOffer(game(), makeRng(i));
      expect(o).toHaveLength(3);
      expect(new Set(o.map((x) => x.id)).size).toBe(3);
      for (const g of ['who', 'how', 'care']) expect(o.filter((x) => BOONS[x.id].group === g).length).toBeLessThanOrEqual(2);
      expect(o.every((x) => x.lv === 1)).toBe(true);
    }
  });

  it('one you hold comes as II, a II never again, a one-time one not while you hold it', () => {
    const s = game(12, { id: 'gold', lv: 1 }, { id: 'guard', lv: 2 }, { id: 'lure', lv: 1 });
    const seen = new Map<string, Set<number>>();
    for (let i = 0; i < 300; i++) for (const o of rollOffer(s, makeRng(i))) (seen.get(o.id) ?? seen.set(o.id, new Set()).get(o.id)!).add(o.lv);
    expect([...seen.get('gold')!]).toEqual([2]);
    expect(seen.has('guard')).toBe(false);
    expect(seen.has('lure')).toBe(false);
    expect([...seen.get('edge')!]).toEqual([1]);
  });

  it('every boon can come up, and each region has something to hunt besides 「!」', () => {
    const all = new Set<BoonId>();
    for (let i = 0; i < 300; i++) for (const o of rollOffer(game(), makeRng(i))) all.add(o.id);
    expect([...all].sort()).toEqual([...BOON_IDS].sort());
    for (const r of [...new Set(WORDS.map((w) => w.region ?? 1))]) expect(huntKinds(r).length, `region ${r}`).toBeGreaterThanOrEqual(3);
  });

  it('the offer waits in the save until it is answered', () => {
    const s = game();
    const o = rollOffer(s, makeRng(3));
    const back = JSON.parse(JSON.stringify(s)) as GameState;
    expect(back.trip?.offer).toEqual(o);
    takeBoon(back, 1);
    expect(back.trip?.offer).toBeUndefined();
    expect(heldBoons(back)).toEqual([o[1]]);
    expect(takeBoon(back, 0)).toBeNull(); // a second press changes nothing
    expect(heldBoons(back)).toHaveLength(1);
  });

  it(`holds ${HOLD}; one more pushes the oldest out, and the card can say which`, () => {
    const s = game(12, { id: 'gold', lv: 1 }, { id: 'edge', lv: 1 }, { id: 'ink', lv: 1 });
    s.trip!.offer = [{ id: 'hard', lv: 1 }, { id: 'gold', lv: 2 }];
    expect(pushedOut(s, s.trip!.offer[0])?.id).toBe('gold');
    expect(pushedOut(s, s.trip!.offer[1])).toBeNull(); // a raise needs no room
    expect(takeBoon(s, 0)!.out?.id).toBe('gold');
    expect(heldBoons(s).map((x) => x.id)).toEqual(['edge', 'ink', 'hard']);
  });

  it('a raise keeps its count and becomes the newest', () => {
    const s = game(12, { id: 'hunt', lv: 1, k: 'der', n: 2 }, { id: 'edge', lv: 1 }, { id: 'ink', lv: 1 });
    s.trip!.offer = [{ id: 'hunt', lv: MAX_LV, k: 'der' }];
    expect(takeBoon(s, 0)!.out).toBeNull();
    expect(heldBoons(s)).toEqual([{ id: 'edge', lv: 1 }, { id: 'ink', lv: 1 }, { id: 'hunt', lv: 2, k: 'der', n: 2 }]);
  });

  it('「都不要」 pays gold once and keeps what you hold', () => {
    const s = game(12, { id: 'edge', lv: 1 });
    rollOffer(s, makeRng(1));
    const g = s.gold;
    expect(skipBoons(s)).toBe(skipGold(s));
    expect(s.gold).toBe(g + skipGold(s));
    expect(skipBoons(s)).toBe(0);
    expect(heldBoons(s)).toEqual([{ id: 'edge', lv: 1 }]);
  });

  it('opens with the elites (9 级)', () => {
    expect(boonsOpen(game(8))).toBe(false);
    expect(boonsOpen(game(9))).toBe(true);
  });

  it('names and texts are short, say what II does, and promise no damage', () => {
    for (const id of BOON_IDS) {
      const k = id === 'hunt' ? ('der' as const) : undefined;
      const one: Boon = { id, lv: 1, k };
      const two: Boon = { id, lv: 2, k };
      expect(boonName(one).length).toBeLessThanOrEqual(6);
      expect(boonText(one).length).toBeLessThanOrEqual(36);
      expect(boonText(one)).not.toMatch(/伤害/);
      if (!BOONS[id].once) expect(boonText(two)).not.toBe(boonText(one));
    }
  });
});

describe('强化: what sets them off', () => {
  it('a streak counts right answers only: a miss starts over, a hinted answer adds nothing, an earned one stays', () => {
    const s = game(12, { id: 'guard', lv: 1 });
    const b = field(s);
    const g = () => held(s, 'guard')!;
    for (let i = 0; i < 4; i++) boonsOnAnswer(s, b, right, log);
    expect(boonProgress(g())).toBe('4/5');
    boonsOnAnswer(s, b, { ok: true, hinted: true }, log);
    expect(boonProgress(g())).toBe('4/5');
    boonsOnAnswer(s, b, { ok: false }, log);
    expect(boonProgress(g())).toBe('0/5');
    for (let i = 0; i < 5; i++) boonsOnAnswer(s, b, right, log);
    expect(boonProgress(g())).toBe('✓');
    expect(b.boonHit).toContain('guard');
    boonsOnAnswer(s, b, { ok: false }, log);
    expect(boonProgress(g())).toBe('✓');
    expect(boonBlocks(s, b, log)).toBe(true);
    expect(boonBlocks(s, b, log)).toBe(false);
  });

  it(`专打: ${HUNT_RUN} of the kind in a row pay on the last; another kind starts it over, II does not mind`, () => {
    for (const lv of [1, 2]) {
      const s = game(12, { id: 'hunt', lv, k: 'der' });
      expect(win(s, field(s, noun('der'))).xp).toBe(1);
      expect(win(s, field(s, noun('der'))).xp).toBe(1);
      expect(win(s, field(s, noun('die'))).xp).toBe(1);
      expect(held(s, 'hunt')!.n).toBe(lv === 1 ? 0 : 2);
      const third = win(s, field(s, noun('der')));
      expect(third.xp).toBe(lv === 1 ? 1 : 2);
      expect(third.names).toEqual(lv === 1 ? [] : ['专打 der II']);
    }
  });

  it('专打: pack mates and elite parts never break it; a 复数怪 is a die', () => {
    const s = game(12, { id: 'hunt', lv: 1, k: 'der', n: 2 });
    const other = field(s, noun('das'));
    other.outcome = 'win';
    boonsOnWin(s, other, makeRng(1), { pack: true });
    expect(held(s, 'hunt')!.n).toBe(2);
    const elite = field(s, noun('das'));
    elite.elite = { scene: 'x', words: [], seg: 0, review: false, rule: null };
    win(s, elite);
    expect(held(s, 'hunt')!.n).toBe(2);
    const pl = field(s, noun('der'));
    pl.pluralMon = true;
    win(s, pl);
    expect(held(s, 'hunt')!.n).toBe(0);
    const s2 = game(12, { id: 'hunt', lv: 1, k: 'die' });
    const pl2 = field(s2, noun('der'));
    pl2.pluralMon = true;
    win(s2, pl2);
    expect(held(s2, 'hunt')!.n).toBe(1);
    expect(isKind(verb, 'v')).toBe(true);
    expect(isKind(verb, 'der')).toBe(false);
  });

  it('深刻, 压轴, 发财, 背水 pay on the win; together at most ×3', () => {
    const s = game(12, { id: 'carve', lv: 1, n: 5 }, { id: 'finish', lv: 1 }, { id: 'edge', lv: 1 });
    const b = field(s);
    boonsOnAnswer(s, b, { ...right, inscribed: true }, log);
    boonsOnAnswer(s, b, { ...right, finisher: true }, log);
    const w = win(s, b);
    expect(w.xp).toBeCloseTo(1 + 1 + 0.4 + 0.15);
    expect(w.names).toEqual(['深刻', '压轴']);
    expect(win(s, field(s)).xp).toBeCloseTo(1.15); // the next fight: only the passive one
    // 1.0.122: a finisher comes up more often than before, so it pays +40 % / +70 % instead of +50 % / ×2.
    expect(boonText({ id: 'finish', lv: 1 })).toContain('经验 +40%');
    expect(boonText({ id: 'finish', lv: 2 })).toContain('经验 +70%');
    const two = game(12, { id: 'finish', lv: 2 });
    const f = field(two);
    boonsOnAnswer(two, f, { ...right, finisher: true }, log);
    expect(win(two, f).xp).toBeCloseTo(1.7);
    const all = game(12, { id: 'carve', lv: 2, on: true }, { id: 'finish', lv: 2 }, { id: 'hunt', lv: 2, k: 'der', n: 2 });
    const c = field(all);
    boonsOnAnswer(all, c, { ...right, finisher: true }, log);
    expect(win(all, c).xp).toBe(XP_CAP);
  });

  it('发财 and 捡漏 want a fight without a mistake: no wrong answer, no wrong stance, no hint', () => {
    for (const bad of [{ ok: false }, { ok: true, slip: true }, { ok: true, hinted: true }]) {
      const s = game(12, { id: 'gold', lv: 1 }, { id: 'find', lv: 1, n: 3 });
      const b = field(s);
      boonsOnAnswer(s, b, bad, log);
      boonsOnAnswer(s, b, right, log);
      const w = win(s, b);
      expect(w.gold).toBe(1);
      expect(w.item).toBeNull();
      expect(held(s, 'find')!.n).toBe(0);
    }
    const s = game(12, { id: 'gold', lv: 1 }, { id: 'find', lv: 1, n: 3 });
    const before = count(s, 'hint') + count(s, 'tablet');
    const w = win(s, field(s));
    expect(w.gold).toBe(2);
    expect(w.item).not.toBeNull();
    expect(count(s, 'hint') + count(s, 'tablet')).toBe(before + 1);
    s.flags.invHint = cap(s, 'hint');
    s.flags.invTablet = cap(s, 'tablet');
    held(s, 'find')!.n = 3;
    expect(win(s, field(s)).item).toBeNull(); // full: nothing is lost, nothing goes over
    expect(count(s, 'hint')).toBe(cap(s, 'hint'));
  });

  it('引怪 goes off with the win, and waits while an elite is owed already', () => {
    const s = game(12, { id: 'lure', lv: 1 });
    s.flags.eliteNext = 12;
    s.flags.eliteTick = 12;
    const b = field(s);
    for (let i = 0; i < 8; i++) boonsOnAnswer(s, b, right, log);
    expect(held(s, 'lure')!.on).toBe(true);
    applyWin(s, won(b), makeRng(5));
    expect(held(s, 'lure')).toBeTruthy();
    eliteBeaten(s, () => 0.5);
    expect(rhythmDue(s)).toBe(false);
    expect(applyWin(s, won(field(s)), makeRng(6)).boons!.names).toEqual(['引怪']);
    expect(rhythmDue(s)).toBe(true);
    expect(heldBoons(s)).toEqual([]);
  });

  it('有货: the next elite leaves gear for sure, and one that would have left some anyway does not use it up', () => {
    const chest = (seed: number, boon: boolean, dry = 0) => {
      const s = game(12, ...(boon ? [{ id: 'gear', lv: 1, on: true } as Boon] : []));
      s.flags.eliteChests = 5;
      s.flags.eliteDry = dry;
      const b = field(s, noun('der'), seed);
      b.elite = { scene: 'r1-a1', words: ['a', 'b', b.word.id], seg: 2, review: false, rule: null };
      expect(gearReady(s)).toBe(boon);
      const r = applyWin(s, won(b), makeRng(seed));
      expect(r.boons?.names ?? []).toEqual(boon && !gearReady(s) ? ['有货'] : []);
      return { c: r.chest!, left: gearReady(s) };
    };
    let empty = 0;
    for (let seed = 1; seed <= 60; seed++) {
      if (!chest(seed, false).c.gear) empty++;
      const r = chest(seed, true);
      expect(r.c.gear).toBeTruthy();
      expect(r.left).toBe(r.c.kind === 'crystal');
    }
    expect(empty).toBeGreaterThan(15);
    // The third after two empty ones is sure by itself.
    expect(chest(3, true, 2)).toMatchObject({ left: true });
  });

  it('nothing works outside the trip\'s field fights', () => {
    const s = game(12, { id: 'edge', lv: 1 }, { id: 'hunt', lv: 1, k: 'der', n: 2 }, { id: 'guard', lv: 1, on: true });
    const b = field(s);
    delete b.trip;
    boonsOnAnswer(s, b, right, log);
    expect(boonBlocks(s, b, log)).toBe(false);
    expect(boonHurt(s, b)).toBe(1);
    expect(win(s, b)).toEqual({ xp: 1, gold: 1, item: null, names: [] });
    expect(held(s, 'hunt')!.n).toBe(2);
  });
});

describe('强化 in a real fight', () => {
  const turn = (s: GameState, b: Battle, ok: boolean) => {
    const q = makeQuestion(s, b, 'attack', makeRng(2));
    return resolveTurn(s, b, 'attack', q, ok ? q.answer ?? '' : 'zzzz', makeRng(3));
  };

  it('a right answer moves the streak, a wrong one ends it and costs the clean win', () => {
    const s = game(12, { id: 'guard', lv: 1 });
    const b = dummy(s);
    expect(turn(s, b, true).correct).toBe(true);
    expect(held(s, 'guard')!.n).toBe(1);
    expect(b.unclean).toBeFalsy();
    b.phase = b.word.art as never;
    turn(s, b, false);
    expect(held(s, 'guard')!.n).toBe(0);
    expect(b.unclean).toBe(true);
  });

  it('背水 doubles a hit, 护身 takes it away, and right answers still cost nothing', () => {
    const hurt = (...h: Boon[]) => {
      const s = game(12, ...h);
      const b = dummy(s);
      const hp = s.hp;
      turn(s, b, false);
      return hp - s.hp;
    };
    const plain = hurt();
    expect(plain).toBeGreaterThan(0);
    expect(hurt({ id: 'edge', lv: 1 })).toBeGreaterThanOrEqual(plain * 2 - 1);
    expect(hurt({ id: 'edge', lv: 1 })).toBeLessThanOrEqual(plain * 2 + 1);
    expect(hurt({ id: 'edge', lv: 1 }, { id: 'guard', lv: 1, on: true })).toBe(0);
    const s = game(12, { id: 'edge', lv: 1 });
    const b = dummy(s);
    turn(s, b, true);
    expect(s.hp).toBe(maxHp(s));
  });

  it('no boon changes the damage you deal', () => {
    const dealt = (...h: Boon[]) => {
      const s = game(12, ...h);
      const b = dummy(s);
      turn(s, b, true);
      return b.monster.maxHp - b.monster.hp;
    };
    const plain = dealt();
    expect(plain).toBeGreaterThan(0);
    for (const id of BOON_IDS) expect(dealt({ id, lv: 2, k: id === 'hunt' ? 'der' : undefined }), id).toBe(plain);
  });

  it('the win pays more XP and gold, and says which boon did it', () => {
    const pay = (...h: Boon[]) => {
      const s = game(12, ...h);
      const b = field(s);
      b.outcome = 'win';
      return applyWin(s, b, makeRng(9));
    };
    const a = pay();
    expect(a.boons).toBeUndefined();
    const b = pay({ id: 'hunt', lv: 1, k: 'der', n: 2 }, { id: 'gold', lv: 1 });
    expect(Math.abs(b.xp - a.xp * 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.gold - a.gold * 2)).toBeLessThanOrEqual(1);
    expect(b.boons?.names).toEqual(['专打 der', '发财']);
  });
});

describe('强化: how a trip ends', () => {
  const lose = (s: GameState, trip = true) => {
    const b = field(s);
    b.trip = trip || undefined;
    b.outcome = 'lose';
    return applyLoss(s, b, { x: 1, y: 1 });
  };

  it('a death leaves them on the 回响; beating it brings them back; a second death first loses them', () => {
    const mine: Boon[] = [{ id: 'edge', lv: 2 }, { id: 'hunt', lv: 1, k: 'das', n: 1 }];
    const s = game(12, ...structuredClone(mine));
    expect(lose(s).newEcho?.boons).toEqual(mine);
    expect(heldBoons(s)).toEqual([]);
    expect(s.echo?.boons).toEqual(mine);
    const again = structuredClone(s);
    const b = startBattle(s, noun('der'), makeRng(1), { isEcho: true });
    b.trip = true;
    b.outcome = 'win';
    expect(applyWin(s, b, makeRng(2)).echoRecovered?.boons).toEqual(mine);
    expect(heldBoons(s)).toEqual(mine);
    expect(s.echo).toBeNull();
    expect(lose(again).lostEcho?.boons).toEqual(mine);
    expect(again.echo?.boons).toBeUndefined();
  });

  it('coming back they join the ones picked since: no more than three, the higher level counts', () => {
    const s = game(12, { id: 'gold', lv: 1 }, { id: 'edge', lv: 1 });
    expect(returnBoons(s, [{ id: 'ink', lv: 1 }, { id: 'edge', lv: 2 }, { id: 'hard', lv: 1 }]).map((b) => b.id)).toEqual(['edge', 'hard']); // no room for 满墨, so it is not announced
    expect(heldBoons(s)).toEqual([{ id: 'hard', lv: 1 }, { id: 'gold', lv: 1 }, { id: 'edge', lv: 2 }]);
  });

  it('a death in a dungeon or a lesson takes none', () => {
    const s = game(12, { id: 'edge', lv: 1 });
    lose(s, false);
    expect(heldBoons(s)).toEqual([{ id: 'edge', lv: 1 }]);
    expect(s.echo?.boons).toBeUndefined();
  });

  it('three cards not picked yet outlast a fall and a rest, as level one again', () => {
    for (const end of [(s: GameState) => void lose(s), (s: GameState) => void clearBoons(s)]) {
      const s = game(12, { id: 'edge', lv: 1 });
      s.trip!.offer = [{ id: 'edge', lv: 2 }, { id: 'ink', lv: 1 }, { id: 'lure', lv: 1 }];
      end(s);
      expect(s.trip).toEqual({ held: [], offer: [{ id: 'edge', lv: 1 }, { id: 'ink', lv: 1 }, { id: 'lure', lv: 1 }] });
      takeBoon(s, 0);
      expect(heldBoons(s)).toEqual([{ id: 'edge', lv: 1 }]);
    }
  });

  it('a rest clears them; a save without any reads as none', () => {
    const s = game(12, { id: 'edge', lv: 1 });
    expect(clearBoons(s)).toHaveLength(1);
    expect(s.trip).toBeUndefined();
    expect(heldBoons(newGame('T', 'student'))).toEqual([]);
  });
});
