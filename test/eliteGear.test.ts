import { describe, expect, it } from 'vitest';
import { maxHp, migrate, newGame, type GameState } from '../src/core/state';
import { makeRng, type Rng } from '../src/core/rng';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import { SCENE_BY_ID, SCENES, scenesOf } from '../src/data/world';
import { startBattle, type Battle } from '../src/core/combat';
import { applyWin } from '../src/core/outcomes';
import { sceneOpen } from '../src/core/sceneProgress';
import { eliteBeaten, eliteFor, ELITE_RHYTHM, noteKill, rhythmDue, rhythmState } from '../src/core/elite';
import { addReviewLuck, CHESTS, chestName, eliteGearChance, ELITE_CHESTS, ELITE_GEAR, gearOwed, openChest, reviewLuck, rollEliteChest, swapGear, type HeldChest } from '../src/core/chest';
import { CONFIG } from '../src/core/config';
import { isPattern } from '../src/core/satzmuster';
import { craftGem, setGem, wornGems } from '../src/core/gems';
import { makeItem } from '../src/core/loot';

// 装备从哪里来 (1.0.118, Lucas 2026-12-25「刷10-15个普通怪会出精英怪，精英怪宝箱才可能掉装备」).
const apfel = WORDS.find((w) => w.de === 'Apfel')!;
const game = (level: number, region = 1): GameState => {
  const s = newGame('T', 'student');
  s.level = level;
  s.region = region as GameState['region'];
  s.flags.firstGreen = true;
  s.hp = maxHp(s);
  return s;
};
const kill = (s: GameState, rng: Rng, change: (b: Battle) => void = () => {}) => {
  const b = startBattle(s, apfel, rng);
  b.outcome = 'win';
  change(b);
  return applyWin(s, b, rng);
};
/** The last part of an elite is beaten. */
const elite = (s: GameState, rng: Rng, change: (b: Battle) => void = () => {}) =>
  kill(s, rng, (b) => {
    b.elite = { scene: 'r1-a1', words: ['a', 'b', 'c'], seg: 2, review: false };
    change(b);
  });

describe('按节奏: one elite after 10–15 monsters', () => {
  it('the first one comes with the first monster beaten at Lv9, then one every 10–15', () => {
    const s = game(8);
    noteKill(s);
    expect(rhythmDue(s)).toBe(false);
    expect(rhythmState(s).kills).toBe(0);
    s.level = 9;
    expect(rhythmDue(s)).toBe(false);
    noteKill(s);
    expect(rhythmDue(s)).toBe(true);
    const rng = makeRng(4);
    for (let round = 0; round < 40; round++) {
      eliteBeaten(s, rng);
      let n = 0;
      while (!rhythmDue(s)) (noteKill(s), (n += 1));
      expect(n).toBeGreaterThanOrEqual(ELITE_RHYTHM.min);
      expect(n).toBeLessThanOrEqual(ELITE_RHYTHM.max);
    }
  });

  it('stays owed until it is beaten; monsters beaten meanwhile count, up to one more elite', () => {
    const s = game(20);
    s.flags.eliteNext = 12;
    for (let i = 0; i < 15; i++) noteKill(s);
    expect(rhythmDue(s)).toBe(true); // running away or falling changes nothing
    eliteBeaten(s, () => 0);
    expect(rhythmState(s)).toEqual({ kills: 3, need: ELITE_RHYTHM.min });
    for (let i = 0; i < 100; i++) noteKill(s);
    eliteBeaten(s, () => 0);
    expect(rhythmDue(s)).toBe(true);
    eliteBeaten(s, () => 0);
    expect(rhythmState(s).kills).toBe(0);
  });

  it('counts every monster beaten, not the elite, a lesson, a trial or the rift', () => {
    const s = game(20);
    const rng = makeRng(1);
    const count = () => rhythmState(s).kills;
    kill(s, rng);
    kill(s, rng, (b) => (b.flees = true)); // a rare one
    expect(count()).toBe(2);
    elite(s, rng);
    kill(s, rng, (b) => (b.tutorial = 'loss'));
    kill(s, rng, (b) => (b.trial = 'a1'));
    expect(count()).toBe(2);
    s.rift = { floor: 1, bless: [] } as unknown as GameState['rift'];
    kill(s, rng);
    expect(count()).toBe(2);
  });
});

describe('an elite always finds three words', () => {
  const at = (region: number) => scenesOf(region as never).filter((sc) => sc.type === 'field' && sc.zone);
  const DAY = 86400000;
  const know = (s: GameState, retired: boolean) => {
    for (const w of WORDS)
      if ((w.region ?? 1) <= (s.region ?? 1)) s.words[w.id] = { stage: 3, due: Date.now() + 90 * DAY, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 2, write: 1, ...(retired ? { retired: Date.now() - DAY, sure: true } : {}) } as never;
  };
  const cases: Array<[string, number, number, boolean]> = [
    ['every word retired', 40, 4, true],
    ['every word 归名, none due', 40, 4, false],
    ['C1 region 17', 165, 17, true],
    ['C1 region 18', 175, 18, true],
    ['C1 region 20 at the last level', 200, 20, true],
  ];
  for (const [name, level, region, retired] of cases)
    it(name, () => {
      const s = game(level, region);
      know(s, retired);
      const fields = at(region);
      expect(fields.length).toBeGreaterThan(0);
      for (let seed = 1; seed <= 5; seed++) {
        const p = eliteFor(s, fields, new Set(), Date.now(), makeRng(seed));
        expect(p).not.toBeNull();
        expect(new Set(p!.words).size).toBe(CONFIG.elite.segs);
        expect(p!.words.every((id) => !!WORD_BY_ID[id])).toBe(true);
        expect(SCENE_BY_ID[p!.scene].region).toBe(region);
      }
    });

  it('waits for three words you have met; not once ten are met and all of them wait for tomorrow', () => {
    const s = game(60, 6);
    const pick = () => eliteFor(s, at(6), new Set(), Date.now(), makeRng(1));
    const words = WORDS.filter((w) => w.region === 6 && !w.tutorial);
    expect(pick()).toBeNull();
    const one = (id: string, more: object) => (s.words[id] = { stage: 1, due: Date.now() + DAY, firstSeen: 1, lastSeen: Date.now(), relapse: 0, correct: 1, wrong: 0, read: 1, ...more } as never);
    for (const w of words.slice(0, 2)) one(w.id, {});
    expect(pick()).toBeNull();
    one(words[2].id, {});
    expect(new Set(pick()!.words)).toEqual(new Set(words.slice(0, 3).map((w) => w.id)));
    for (const w of words.slice(0, 9)) one(w.id, { pend: Date.now() });
    expect(pick()).toBeNull();
    one(words[9].id, { pend: Date.now() });
    expect(pick()!.words.every((id) => !s.words[id])).toBe(true);
  });

  it('on every map and in each of its fields, also when every word there is retired', () => {
    for (const region of [...new Set(SCENES.map((sc) => sc.region))]) {
      const s = game(Math.min(200, region * 10), region);
      know(s, true);
      for (const zone of new Set(at(region).map((sc) => sc.zone)))
        expect(eliteFor(s, at(region).filter((sc) => sc.zone === zone), new Set(), Date.now(), makeRng(1))?.words, `${region} ${zone}`).toHaveLength(CONFIG.elite.segs);
    }
  });

  it('a C1 map has no words of its own: monsters stand there, and the elite brings words of the region before', () => {
    for (const region of [17, 18, 19, 20]) {
      const s = game(200, region);
      know(s, false);
      const fields = at(region);
      expect(fields.length === 0 || fields.every((sc) => !sc.words?.length && sceneOpen(s, sc)), `${region}`).toBe(true);
      if (fields.length) expect(eliteFor(s, fields, new Set(), Date.now(), makeRng(1))!.words.map((id) => WORD_BY_ID[id].region), `${region}`).toEqual([16, 16, 16]);
    }
  });

  it('takes words you met, but not the ones of the last minutes while there are others', () => {
    const s = game(12);
    const fields = at(1);
    const t = Date.now();
    const seen = (id: string, ago: number) => (s.words[id] = { stage: 1, due: t + DAY, firstSeen: 1, lastSeen: t - ago, relapse: 0, correct: 1, wrong: 0, read: 1, write: 0 } as never);
    const near = fields[0].words!.filter((id) => WORD_BY_ID[id]).slice(0, 3);
    const far = fields[1].words!.filter((id) => WORD_BY_ID[id]).slice(0, 3);
    for (const id of near) seen(id, 1000);
    expect(new Set(eliteFor(s, fields, new Set(), t, makeRng(1))!.words)).toEqual(new Set(near));
    // Three older ones from two other scenes are better than the three of a minute ago.
    const mixed = [...far.slice(0, 2), fields[2].words!.find((id) => WORD_BY_ID[id])!];
    for (const id of mixed) seen(id, 60 * 60000);
    expect(eliteFor(s, fields, new Set(), t, makeRng(1))!.scene).toBe(fields[0].id);
    expect(new Set(eliteFor(s, fields, new Set(), t, makeRng(1))!.words)).toEqual(new Set(mixed));
    for (const id of far) seen(id, 60 * 60000);
    const p = eliteFor(s, fields, new Set(), t, makeRng(1))!;
    expect(p.scene).toBe(fields[1].id);
    expect(new Set(p.words)).toEqual(new Set(far));
  });

  it('never takes a sentence pattern: an elite asks for a word and its forms', () => {
    const t = Date.now();
    for (const [level, region] of [[9, 1], [25, 3], [60, 6], [120, 12]]) {
      const s = game(level, region);
      know(s, false);
      // The patterns are the most overdue: they would come first.
      for (const w of WORDS) if (isPattern(w) && s.words[w.id]) Object.assign(s.words[w.id], { due: t - 90 * DAY, stage: 1 });
      const fields = at(region);
      let challenged = 0;
      for (let seed = 1; seed <= 120; seed++) {
        const from = seed % fields.length;
        const p = eliteFor(s, [...fields.slice(from), ...fields.slice(0, from)], new Set(), t, makeRng(seed))!;
        expect(p.words.filter((id) => isPattern(WORD_BY_ID[id])), `${level} ${p.words}`).toEqual([]);
        if (p.challengeSeg !== undefined) challenged++;
      }
      // (One in three brings a word you have not met as its last part: that one is no pattern either.)
      expect(challenged).toBeGreaterThan(0);
    }
  });

  it('a word from an earlier region stands at the level it is given', () => {
    const s = game(40, 4);
    s.words[apfel.id] = { stage: 3, due: Date.now() + 90 * DAY, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 2, write: 1 } as never;
    expect(startBattle(s, apfel, makeRng(1), { elite: true, minLvl: 40 }).monster.lvl).toBe(40);
    expect(startBattle(s, apfel, makeRng(1), { elite: true }).monster.lvl).toBeLessThan(40);
  });
});

describe('gear only from the elites', () => {
  it('a plain monster drops none from Lv9 on, about one in ten before', () => {
    const rng = makeRng(7);
    for (const level of [9, 30, 120]) {
      const s = game(level);
      for (let i = 0; i < 400; i++) {
        const r = kill(s, rng);
        expect(r.drop).toBeNull();
        if (r.chest) expect(['wood', 'forgotten']).toContain(r.chest.kind);
      }
      expect(s.bag).toEqual([]);
    }
    const s = game(7);
    let n = 0;
    for (let i = 0; i < 2000; i++) {
      if (kill(s, rng).drop) n++;
      s.bag = [];
      s.level = 7;
      s.xp = 0;
    }
    expect(n / 2000).toBeGreaterThan(0.07);
    expect(n / 2000).toBeLessThan(0.13);
  });

  it('the first green pen of the gear lesson still comes with the next monster', () => {
    for (const level of [3, 30]) {
      const s = game(level);
      s.flags.firstGreen = false;
      const { drop } = kill(s, makeRng(2));
      expect(drop?.slot).toBe('pen');
      expect(drop?.quality).toBe('green');
    }
  });

  it('wood and forgotten chests hold gold and shards, no gear', () => {
    const s = game(20);
    for (const c of [{ kind: 'wood', ilvl: 20 }, { kind: 'wood', ilvl: 20, times: 2 }, { kind: 'forgotten', ilvl: 20 }] as HeldChest[]) {
      const r = openChest(s, c, makeRng(1));
      expect(r.items).toEqual([]);
      expect(r.gold).toBeGreaterThan(0);
      expect(r.shards).toBe((CHESTS[c.kind].shards ?? 0) * (c.times ?? 1));
    }
    expect(s.bag).toEqual([]);
  });

  it('every elite leaves a chest, only with its last part', () => {
    const rng = makeRng(3);
    const s = game(12);
    expect(elite(s, rng, (b) => (b.elite!.seg = 1)).chest).toBeNull();
    for (let i = 0; i < 50; i++) expect(ELITE_CHESTS.map((r) => r.kind)).toContain(elite(s, rng).chest?.kind);
  });
});

describe('精英宝箱', () => {
  const N = 6000;
  /** How N chests in a row come out; `clean` = the share of fights without a mistake. */
  const run = (clean: number, seed = 11) => {
    const s = game(30);
    const rng = makeRng(seed);
    const kinds: Record<string, number> = {};
    const q: Record<string, number> = {};
    let gear = 0;
    let dry = 0;
    let worst = 0;
    for (let i = 0; i < N; i++) {
      const { chest } = rollEliteChest(s, 30, rng, { clean: rng() < clean });
      kinds[chest.kind] = (kinds[chest.kind] ?? 0) + 1;
      if (chest.gear) (gear++, (q[chest.gear] = (q[chest.gear] ?? 0) + 1), (dry = 0));
      else worst = Math.max(worst, ++dry);
    }
    return { s, kinds, q, gear: gear / N, worst };
  };

  it('about 6 in 10 dark, 3 silver, 1 crystal; without a mistake more of the better ones', () => {
    const usual = run(0.35);
    expect(usual.kinds.dark / N).toBeGreaterThan(0.53);
    expect(usual.kinds.dark / N).toBeLessThan(0.66);
    expect(usual.kinds.silver / N).toBeGreaterThan(0.24);
    expect(usual.kinds.silver / N).toBeLessThan(0.36);
    expect(usual.kinds.crystal / N).toBeGreaterThan(0.06);
    expect(usual.kinds.crystal / N).toBeLessThan(0.15);
    const all = run(1);
    expect(all.kinds.crystal).toBeGreaterThan(run(0).kinds.crystal * 2);
    expect(all.kinds.dark).toBeLessThan(run(0).kinds.dark);
  });

  it('gear stays rare: six in ten elites at the most usual, never more than three to one piece', () => {
    const r = run(0.35);
    expect(r.gear).toBeGreaterThan(0.5);
    expect(r.gear).toBeLessThan(0.68);
    expect(r.worst).toBeLessThanOrEqual(ELITE_GEAR.dry);
    const total = Object.values(r.q).reduce((a, b) => a + b, 0);
    expect(r.q.green / total).toBeGreaterThan(0.6);
    expect(r.q.orange / total).toBeLessThan(0.1);
  });

  it('a better chest is better in every way; crystal always holds gear', () => {
    for (let i = 1; i < ELITE_CHESTS.length; i++) {
      const [a, b] = [ELITE_CHESTS[i - 1], ELITE_CHESTS[i]];
      expect(b.gear).toBeGreaterThan(a.gear);
      expect(b.green).toBeLessThan(a.green);
      expect(b.orange).toBeGreaterThan(a.orange);
      expect(b.clean / b.weight).toBeGreaterThan(a.clean / a.weight);
    }
    const s = game(30);
    for (let i = 0; i < 200; i++) expect(rollEliteChest(s, 30, makeRng(i), { kind: 'crystal' }).chest.gear).toBeTruthy();
    expect(ELITE_CHESTS.map((r) => chestName({ kind: r.kind }).split(' ')[1])).toEqual(['◈', '◈◈', '◈◈◈']);
  });

  it('the first one holds gear; after two without, the next does, and it says so', () => {
    const s = game(12);
    const never: Rng = () => 0.999;
    expect(rollEliteChest(s, 12, never, { kind: 'dark' }).why).toBe('first');
    const two = [1, 2].map(() => rollEliteChest(s, 12, never, { kind: 'dark' }));
    expect(two.map((x) => x.why)).toEqual([null, null]);
    expect(gearOwed(s)).toBe('dry');
    expect(openChest(s, two[1].chest, never).nextSure).toBe(true);
    expect(rollEliteChest(s, 12, never, { kind: 'dark' }).why).toBe('dry');
    expect(gearOwed(s)).toBeNull();
  });

  it('what it holds is settled when it falls: opening it later or again rolls nothing', () => {
    const s = game(12);
    const { chest } = rollEliteChest(s, 12, makeRng(5));
    const saved = migrate(JSON.parse(JSON.stringify({ ...s, chests: [chest] })))!;
    expect(saved.chests).toEqual([chest]);
    const r = openChest(saved, saved.chests![0], makeRng(99));
    expect(r.items[0].quality).toBe(chest.gear);
    const none = openChest(saved, { kind: 'dark', ilvl: 12, gear: null }, makeRng(99), true);
    expect(none.items).toEqual([]);
    expect(none.gold).toBeGreaterThan(0);
  });

  it('the lock written right doubles the shards and rolls the quality twice; gold is the same', () => {
    const s = game(30);
    const c: HeldChest = { kind: 'silver', ilvl: 30, gear: 'green' };
    const wrong = openChest(s, c, makeRng(1), false);
    const right = openChest(s, c, makeRng(1), true);
    expect(right.shards).toBe(wrong.shards * 2);
    expect(right.gold).toBe(wrong.gold);
    expect(wrong.rolls[0]).toHaveLength(1);
    expect(right.rolls[0]).toHaveLength(2);
  });

  it('the gear of every chest goes into a full bag too', () => {
    for (const [c, n] of [[{ kind: 'dark', ilvl: 30, gear: 'purple' }, 1], [{ kind: 'iron', ilvl: 30 }, 1], [{ kind: 'gold', ilvl: 30 }, 3]] as const) {
      const s = game(30);
      while (s.bag.length < CONFIG.loot.bagSize) s.bag.push(makeItem(makeRng(s.bag.length), 30, 'white'));
      const r = openChest(s, c, makeRng(1));
      expect(r.items).toHaveLength(n);
      expect(s.bag.slice(CONFIG.loot.bagSize)).toEqual(r.items);
    }
  });

  it('reviews raise the chance, at most five for one chest, and are kept when it had gear anyway', () => {
    const s = game(30);
    for (let i = 0; i < 30; i++) addReviewLuck(s);
    expect(reviewLuck(s)).toBe(ELITE_GEAR.bank);
    expect(eliteGearChance(s, 0.35)).toBeCloseTo(0.35 + ELITE_GEAR.perChest * ELITE_GEAR.review);
    rollEliteChest(s, 30, () => 0.999, { kind: 'dark' }); // the first: gear whatever the roll says
    expect(reviewLuck(s)).toBe(ELITE_GEAR.bank);
    rollEliteChest(s, 30, () => 0.999, { kind: 'dark' });
    expect(reviewLuck(s)).toBe(ELITE_GEAR.bank - ELITE_GEAR.perChest);
  });

  it('62+ with 言石 worn: no gear carves each one further, and gear can be given up for that', () => {
    const s = game(62);
    s.shardBal = { '1': 500 };
    s.gram = { boards: ['kein', 'mein'] } as never;
    const pen = makeItem(makeRng(2), 62, 'purple', 'pen');
    s.equipped.pen = pen;
    const g = craftGem(s, 'kein', true, makeRng(1)).gem!;
    setGem(s, g.id, pen.id);
    expect(wornGems(s)).toHaveLength(1);
    expect(openChest(s, { kind: 'dark', ilvl: 62, gear: null }, makeRng(1)).carved).toEqual({ n: 1, full: 0 });
    const r = openChest(s, { kind: 'dark', ilvl: 62, gear: 'green' }, makeRng(1));
    expect(r.swap).toBe(1);
    const n = s.bag.length;
    expect(swapGear(s, r)).toBe(true);
    expect(s.bag).toHaveLength(n - 1);
    expect(r.items).toEqual([]);
    expect(r.carved?.n).toBe(1);
    expect(swapGear(s, r)).toBe(false);
  });
});

describe('old saves', () => {
  it('keep every piece of gear, worn and in the bag, as it was', () => {
    const s = game(45, 5);
    const rng = makeRng(8);
    for (const slot of ['pen', 'coat', 'amulet'] as const) s.equipped[slot] = { ...makeItem(rng, 44, 'purple', slot), tier: 3, region: 5 };
    for (let i = 0; i < 12; i++) s.bag.push({ ...makeItem(rng, 40 + (i % 5), i % 3 ? 'green' : 'orange'), tier: 2, region: 4 });
    s.gearKills = { '5': 400 };
    s.shardBal = { '5': 120 };
    s.flags.eliteTick = 7;
    s.flags.eliteNext = 13;
    s.flags.eliteDayN = 3;
    const gear = JSON.stringify([s.equipped, s.bag, s.gearKills, s.shardBal, s.gold]);
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(JSON.stringify([back.equipped, back.bag, back.gearKills, back.shardBal, back.gold])).toBe(gear);
    expect(rhythmState(back)).toEqual({ kills: 7, need: 13 }); // the count of 1.0.79 goes on
  });
});
