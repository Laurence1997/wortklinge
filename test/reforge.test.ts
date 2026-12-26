// 重铸石 (游戏设计 九, 1.0.121): where a stone comes from, what a sentence is worth, which new lines can come, and what waits in
// the save.
import { describe, expect, it } from 'vitest';
import { openChest, type HeldChest } from '../src/core/chest';
import { startBattle } from '../src/core/combat';
import { AFFIX_RANGE, affixRange, makeItem } from '../src/core/loot';
import { applyWin } from '../src/core/outcomes';
import { canReforge, counted, readStone, REFORGE, rollAffixes, rollStone, stones, stoneTask, stoneWords, stoneWritten, strike, takeLine, waiting, type Spot, type StoneChest, type StoneTask } from '../src/core/reforge';
import { FX_IDS, LINE_KINDS } from '../src/core/gearlines';
import { between, makeRng, shuffle, type Rng } from '../src/core/rng';
import { dmgAffix, newGame, type GameState } from '../src/core/state';
import type { Affix, AffixKey, Fx, GearLine, Item, Quality, Slot } from '../src/core/types';
import { usesWord } from '../src/core/journal';
import { WORDS } from '../src/data/words';

const T0 = Date.now();
const DAY = 86_400_000;
/** A player who has met the words of the regions up to this level; the first ones are the most overdue. */
const player = (level: number, words = WORDS.filter((w) => w.lvl <= level)): GameState => {
  const s = newGame('T', 'student', T0);
  s.level = level;
  words.forEach((w, i) => (s.words[w.id] = { stage: 3, due: T0 - DAY * 30 + i * 60_000, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never));
  return s;
};
/** A piece with these percentages and nothing else, as in a save from before 1.0.125. */
const item = (slot: Slot, quality: Quality, affixes: Affix[], id: string = slot): Item => ({ ...makeItem(makeRng(1), 20, quality, slot), id, affixes, fx: undefined, lines: undefined });
const line = (key: AffixKey, value: number): Affix => ({ key, value });
const aff = (i: number): Spot => ({ kind: 'aff', i });
const KINDS = Object.keys(AFFIX_RANGE) as AffixKey[];
/** The percentages a piece of this quality used to come with. */
const oldLines = (rng: Rng, q: Quality): Affix[] =>
  shuffle(rng, KINDS)
    .slice(0, ({ white: 0, green: 1, purple: 2, orange: 3, red: 4 })[q])
    .map((key) => line(key, Math.round(between(rng, ...affixRange(key, q)) * 100) / 100));

describe('从哪里来: only elites\' chests', () => {
  it('nothing below level 17, and the first chest from there on holds one', () => {
    const s = player(16, []);
    for (let i = 0; i < 20; i++) expect(rollStone(s, 'crystal', () => 0)).toBe(false);
    expect(s.forge?.stoneDry).toBeUndefined();
    s.level = 17;
    expect(rollStone(s, 'dark', () => 0.999)).toBe(true);
    expect(stones(s)).toBe(1);
  });

  it('dark 10%, silver 25%, crystal always; the 8th has one after 7 without', () => {
    const s = player(30, []);
    rollStone(s, 'dark', () => 0.999);
    for (let i = 0; i < 7; i++) expect(rollStone(s, 'silver', () => 0.999)).toBe(false);
    expect(rollStone(s, 'dark', () => 0.999)).toBe(true);
    expect(rollStone(s, 'crystal', () => 0.999)).toBe(true);
    expect(rollStone(s, 'dark', () => 0.099)).toBe(true);
    expect(rollStone(s, 'dark', () => 0.101)).toBe(false);
    expect(rollStone(s, 'silver', () => 0.249)).toBe(true);
    expect(rollStone(s, 'silver', () => 0.251)).toBe(false);
  });

  it('a crystal chest of a boss in the rift is no sure stone, though it is opened after the run', () => {
    const s = player(200, []), rift: HeldChest = { kind: 'crystal', ilvl: 210, gear: null }, field: HeldChest = { ...rift, elite: '20-1' };
    openChest(s, rift, () => 0.999); // the first one
    expect(openChest(s, rift, () => 0.251).stone).toBeUndefined();
    expect(openChest(s, rift, () => 0.249).stone).toBe(true);
    expect(openChest(s, field, () => 0.999).stone).toBe(true);
    expect(stones(s)).toBe(3);
  });

  it('the chest of a field elite says so; the stone lies on top of everything else in it', () => {
    const rng = makeRng(2), s = player(30), b = startBattle(s, WORDS.find((w) => w.de === 'Apfel')!, rng);
    Object.assign(b, { outcome: 'win', elite: { scene: 'r1-a1', words: ['a', 'b', 'c'], seg: 2, review: false } });
    const { chest } = applyWin(s, b, rng);
    expect(chest?.elite).toBe('r1-a1');
    const r = openChest(s, { ...chest!, kind: 'crystal', gear: 'purple' }, rng, true);
    expect(r.stone).toBe(true);
    expect(r.items).toHaveLength(1);
    expect(r.gold * r.shards).toBeGreaterThan(0);
    expect(stones(s)).toBe(1);
  });

  it('no other chest has one', () => {
    const rng = makeRng(4), s = player(100, []);
    for (const kind of ['wood', 'iron', 'gold', 'forgotten'] as const) for (let i = 0; i < 40; i++) expect(openChest(s, { kind, ilvl: 100 }, rng).stone).toBeUndefined();
    expect(s.forge?.stones).toBeUndefined();
  });

  it('about one from every four chests at 6 : 3 : 1', () => {
    const rng = makeRng(7), s = player(40, []);
    const kinds: StoneChest[] = ['dark', 'dark', 'dark', 'dark', 'dark', 'dark', 'silver', 'silver', 'silver', 'crystal'];
    const n = 20_000;
    for (let i = 0; i < n; i++) rollStone(s, kinds[Math.floor(rng() * 10)], rng);
    expect(n / stones(s)).toBeGreaterThan(3.6);
    expect(n / stones(s)).toBeLessThan(4);
  });
});

describe('新词缀: nothing useless comes', () => {
  it('two different kinds, none of the piece\'s other lines, the same kind only higher, all in the range of its quality', () => {
    const rng = makeRng(3), s = player(40, []);
    for (const q of ['green', 'purple', 'orange', 'red'] as Quality[])
      for (let i = 0; i < 400; i++) {
        const it0 = item('coat', q, oldLines(rng, q));
        const at = Math.floor(rng() * it0.affixes.length), old = it0.affixes[at];
        const got = rollAffixes(s, it0, at, 2, rng);
        expect(got).toHaveLength(2);
        expect(got[0].key).not.toBe(got[1].key);
        for (const a of got) {
          expect(it0.affixes.some((x, j) => j !== at && x.key === a.key)).toBe(false);
          if (a.key === old.key) expect(a.value).toBeGreaterThan(old.value);
          const [lo, hi] = affixRange(a.key, q);
          expect(a.value).toBeGreaterThanOrEqual(Math.round(lo * 100) / 100);
          expect(a.value).toBeLessThanOrEqual(Math.round(hi * 100) / 100);
        }
      }
  });

  it('every kind can come, the old one too', () => {
    const rng = makeRng(5), s = player(40, []);
    const seen = (it0: Item) => [...new Set(Array.from({ length: 300 }, () => rollAffixes(s, it0, 0, 2, rng)).flat().map((a) => a.key))].sort();
    expect(seen(item('coat', 'green', [line('hp', 0.05)]))).toEqual([...KINDS].sort());
    // HP and 答错受伤 are armour's: a weapon gets neither, unless that is the old line.
    expect(seen(item('pen', 'green', [line('xp', 0.02)]))).toEqual(KINDS.filter((k) => k !== 'hp' && k !== 'wrongDmgReduce').sort());
    expect(seen(item('pen', 'green', [line('hp', 0.05)]))).toEqual(KINDS.filter((k) => k !== 'wrongDmgReduce').sort());
    // Already the best of its kind: that kind has nothing to offer.
    const top = item('pen', 'green', [line('hp', 0.08)]);
    for (let i = 0; i < 300; i++) expect(rollAffixes(s, top, 0, 2, rng).some((a) => a.key === 'hp')).toBe(false);
  });

  it('damage never goes over the cap of 30%, worn or not', () => {
    const rng = makeRng(9), s = player(60, []);
    s.equipped = { pen: item('pen', 'orange', [line('dmg', 0.2), line('hp', 0.2), line('xp', 0.08)]), coat: item('coat', 'purple', [line('hp', 0.1), line('pen', 0.05)]) };
    // 20% elsewhere leaves 10%, less than a purple line gives.
    for (let i = 0; i < 300; i++) expect(rollAffixes(s, s.equipped.coat!, 0, 2, rng).some((a) => a.key === 'dmg')).toBe(false);
    // An orange coat in the bag would take the purple one's place: 13% is left for it, an orange line starts at 17%.
    s.equipped.coat = item('coat', 'purple', [line('dmg', 0.13), line('pen', 0.05)]);
    s.equipped.pen!.affixes[0] = line('dmg', 0.12);
    const bag = item('coat', 'orange', [line('hp', 0.15), line('pen', 0.06), line('vsFem', 0.15)], 'bag');
    s.bag = [bag];
    let best = 0;
    for (let i = 0; i < 600; i++) for (const a of rollAffixes(s, bag, 0, 2, rng)) if (a.key === 'dmg') best = Math.max(best, a.value);
    expect(best).toBe(0.18);
    s.equipped.coat = { ...bag, affixes: [line('dmg', best), ...bag.affixes.slice(1)] };
    expect(dmgAffix(s)).toBeCloseTo(0.3);
  });

  it('the caps of experience, drops and wrong answers hold too, with 言灵精通 and the glasses counted in', () => {
    const rng = makeRng(11), s = player(200, []);
    const can = (it0: Item) => new Set(Array.from({ length: 200 }, () => rollAffixes(s, it0, 0, 2, rng)).flat().map((a) => a.key));
    const coat = item('coat', 'green', [line('hp', 0.08)]);
    s.equipped = { coat, pen: item('pen', 'red', [line('xp', 0.09), line('dropRate', 0.34), line('wrongDmgReduce', 0.13)]) };
    expect([...can(coat)]).toEqual(expect.arrayContaining(['xp', 'dropRate', 'wrongDmgReduce']));
    s.equipped.amulet = item('amulet', 'red', [line('xp', 0.09), line('dropRate', 0.34)]);
    s.equipped.dict = item('dict', 'red', [line('xp', 0.09)]);
    s.equipped.phones = item('phones', 'green', [line('xp', 0.03)]);
    expect(can(coat).has('xp')).toBe(false);
    s.flags.mastery_dropRate = 30;
    expect(can(coat).has('dropRate')).toBe(false);
    s.equipped.glasses = item('glasses', 'red', [line('wrongDmgReduce', 0.13)]);
    s.equipped.dict.affixes.push(line('wrongDmgReduce', 0.13));
    s.flags.mastery_wrongDmgReduce = 40;
    expect(can(coat).has('wrongDmgReduce')).toBe(false);
  });

  it('there is always something to choose from, whatever you wear', () => {
    const rng = makeRng(13), s = player(200, []);
    const full = (slot: Slot) => item(slot, 'red', [line('dmg', 0.25), line('xp', 0.09), line('dropRate', 0.34), line('wrongDmgReduce', 0.13)]);
    s.equipped = { pen: full('pen'), amulet: full('amulet'), dict: full('dict'), glasses: { ...full('glasses'), main: 0.2 }, phones: full('phones') };
    s.equipped.coat = item('coat', 'red', [line('hp', 0.23), line('pen', 0.08), line('vsMasc', 0.23), line('vsFem', 0.23)]);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 50; k++) expect(rollAffixes(s, s.equipped.coat, i, 2, rng).length).toBeGreaterThan(0);
  });

  it('says how much of a line counts once its kind is over the cap', () => {
    const s = player(60, []);
    s.equipped = { pen: item('pen', 'orange', [line('dmg', 0.22)]), amulet: item('amulet', 'orange', [line('dmg', 0.2), line('hp', 0.15)]) };
    expect(counted(s, s.equipped.amulet!, 0)).toBeCloseTo(0.08);
    expect(counted(s, s.equipped.amulet!, 1)).toBeCloseTo(0.15);
  });
});

describe('用一颗: the stone is spent when the new lines appear', () => {
  const ready = (n = 2) => {
    const s = player(30, []);
    s.equipped = { pen: item('pen', 'purple', [line('hp', 0.1), line('xp', 0.04)]) };
    s.forge = { stones: n, stoneDry: 0 };
    return s;
  };

  it('right gives two new lines, a slip one, wrong nothing and keeps the stone', () => {
    const s = ready();
    expect(strike(s, 'pen', aff(0), 'wrong', makeRng(1))).toBe(false);
    expect(stones(s)).toBe(2);
    expect(strike(s, 'pen', aff(0), 'near', makeRng(1))).toBe(true);
    expect(waiting(s)!.options).toHaveLength(1);
    expect(stones(s)).toBe(1);
    takeLine(s, null);
    expect(s.equipped.pen!.affixes).toEqual([line('hp', 0.1), line('xp', 0.04)]);
    expect(strike(s, 'pen', aff(0), 'mine', makeRng(2))).toBe(true);
    expect(waiting(s)!.options).toHaveLength(2);
    expect(stones(s)).toBe(0);
  });

  it('only the chosen line changes', () => {
    const s = ready();
    strike(s, 'pen', aff(1), 'right', makeRng(4));
    const [, two] = waiting(s)!.options;
    takeLine(s, 5); // no such line
    expect(waiting(s)).not.toBeNull();
    takeLine(s, 1);
    expect(s.equipped.pen!.affixes).toEqual([line('hp', 0.1), two]);
    expect(waiting(s)).toBeNull();
  });

  it('a 大词条 becomes one of two others of the same level, a 小词条 one of two the weapon does not have', () => {
    const s = player(40, []), rng = makeRng(8);
    for (const q of ['purple', 'orange', 'red'] as Quality[])
      for (let i = 0; i < 60; i++) {
        s.equipped = { pen: { ...makeItem(rng, 40, q, 'pen'), id: 'pen', unidentified: undefined } };
        s.forge = { stones: 2, stoneDry: 0 };
        const { fx, lines } = structuredClone(s.equipped.pen!);
        expect(strike(s, 'pen', { kind: 'fx', i: 0 }, 'right', rng)).toBe(true);
        const big = waiting(s)!;
        expect(big.old).toEqual(fx);
        expect(big.options).toHaveLength(2);
        expect(new Set([fx!.id, ...big.options.map((x) => (x as Fx).id)]).size).toBe(3);
        expect(big.options.every((x) => (x as Fx).lv === fx!.lv && FX_IDS.includes((x as Fx).id))).toBe(true);
        takeLine(s, 0);
        expect(s.equipped.pen!.fx).toEqual(big.options[0]);
        expect(s.equipped.pen!.lines).toEqual(lines);

        const n = Math.floor(rng() * lines!.length);
        expect(strike(s, 'pen', { kind: 'line', i: n }, 'right', rng)).toBe(true);
        const small = waiting(s)!, name = (x: unknown) => `${(x as GearLine).on} ${(x as GearLine).get}`;
        expect(new Set([...lines!, ...small.options].map(name)).size).toBe(lines!.length + 2);
        expect(small.options.every((x) => LINE_KINDS.some((k) => name(k) === name(x)))).toBe(true);
        takeLine(s, 1);
        expect(s.equipped.pen!.lines).toEqual(lines!.map((x, j) => (j === n ? small.options[1] : x)));
      }
  });

  it('no 大词条 that a weapon in another slot gives you anyway; a stronger one may come', () => {
    const s = player(40, []), rng = makeRng(9);
    const wear = (slot: Slot, q: Quality, id: Fx['id']) => (s.equipped[slot] = { ...makeItem(rng, 40, q, slot), id: slot, unidentified: undefined, fx: { id, lv: q === 'purple' ? 1 : 2 } });
    wear('pen', 'orange', 'more');
    wear('amulet', 'orange', 'stack');
    wear('dict', 'purple', 'ear');
    s.bag = [{ ...makeItem(rng, 40, 'orange', 'pen'), id: 'bag', unidentified: undefined, fx: { id: 'kin', lv: 2 } }];
    const come = (id: string) => {
      const out = new Set<string>();
      for (let i = 0; i < 80; i++) {
        s.forge = { stones: 1, stoneDry: 0 };
        strike(s, id, { kind: 'fx', i: 0 }, 'right', rng);
        for (const x of waiting(s)!.options) out.add((x as Fx).id);
        takeLine(s, null);
      }
      return out;
    };
    // The worn pen: not its own, not the amulet's; 只听 at level II is more than the dictionary's.
    expect(come('pen')).toEqual(new Set(FX_IDS.filter((x) => x !== 'more' && x !== 'stack')));
    // One in the bag would take the place of the worn pen, so what that has may come.
    expect(come('bag')).toEqual(new Set(FX_IDS.filter((x) => x !== 'kin' && x !== 'stack')));
    // A purple one gains nothing from what an orange one has.
    expect(come('dict')).toEqual(new Set(FX_IDS.filter((x) => !['ear', 'more', 'stack'].includes(x))));
  });

  it('new lines that waited when 1.0.125 came say nothing of their sort: they are percentages', () => {
    const s = ready(1);
    s.forge!.newLines = { item: 'pen', line: 1, options: [line('dmg', 0.12), line('pen', 0.05)] };
    expect(waiting(s)).toMatchObject({ at: aff(1), old: line('xp', 0.04) });
    takeLine(s, 0);
    expect(s.equipped.pen!.affixes).toEqual([line('hp', 0.1), line('dmg', 0.12)]);
  });

  it('the choice waits in the save: a reload rolls nothing again and costs nothing more', () => {
    const s = ready();
    strike(s, 'pen', aff(0), 'right', makeRng(4));
    const again: GameState = JSON.parse(JSON.stringify(s));
    expect(waiting(again)!.options).toEqual(waiting(s)!.options);
    expect(strike(again, 'pen', aff(0), 'right', makeRng(5))).toBe(false);
    expect(stones(again)).toBe(1);
    // Taken off in between: it is the same piece, in the bag.
    again.bag.push(again.equipped.pen!);
    delete again.equipped.pen;
    const [one] = waiting(again)!.options;
    takeLine(again, 0);
    expect(again.bag[0].affixes[0]).toEqual(one);
  });

  it('the piece was sold in between: the stone comes back', () => {
    const s = ready(1);
    strike(s, 'pen', aff(0), 'right', makeRng(4));
    expect(stones(s)).toBe(0);
    s.equipped = {};
    expect(waiting(s)).toBeNull();
    expect(stones(s)).toBe(1);
    expect(waiting(s)).toBeNull();
    expect(stones(s)).toBe(1);
  });

  it('not without a stone, not on white or unidentified gear or on armour', () => {
    const s = ready(0);
    expect(strike(s, 'pen', aff(0), 'right', makeRng(1))).toBe(false);
    s.forge!.stones = 3;
    s.bag = [item('coat', 'white', [], 'w'), { ...makeItem(makeRng(2), 30, 'purple', 'pen'), id: 'u', unidentified: true }, makeItem(makeRng(2), 30, 'red', 'coat')];
    expect(s.bag.map(canReforge)).toEqual([false, false, false]);
    expect(strike(s, 'w', aff(0), 'right', makeRng(1))).toBe(false);
    expect(strike(s, 'u', aff(0), 'right', makeRng(1))).toBe(false);
    expect(strike(s, 'gone', aff(0), 'right', makeRng(1))).toBe(false);
    expect(stones(s)).toBe(3);
  });
});

describe('写哪一句: the word that most needs a review', () => {
  it('every level from 17 gets one, with nothing in it the player has not met', () => {
    for (const lv of [17, 25, 30, 45, 60, 81, 121, 200]) {
      const s = player(lv), t = stoneTask(s, makeRng(lv))!;
      expect(t, `level ${lv}`).toBeTruthy();
      expect(t.whole.cues, t.whole.answer).toEqual([]);
      expect(t.whole.kind === 'short', `${lv}: ${t.whole.answer}`).toBe(lv < 30);
    }
  });

  it('is a sentence, not a greeting (Kein Problem!); below level 30 a short one', () => {
    for (const lv of [17, 29, 60]) {
      const s = player(lv);
      for (let i = 0; i < 60; i++) {
        const t = stoneTask(s, makeRng(i))!, n = t.whole.answer.split(' ').length;
        expect(n, t.whole.answer).toBeGreaterThan(2);
        if (lv < 30) expect(n, t.whole.answer).toBeLessThan(7);
        delete s.words[t.word.id];
      }
    }
  });

  it('takes the most overdue one, and not the ones just asked', () => {
    const s = player(30);
    const got: string[] = [];
    for (let i = 0; i < 15; i++) {
      const t = stoneTask(s, makeRng(i))!;
      expect(got.slice(-REFORGE.recent)).not.toContain(t.word.id);
      stoneWritten(s, t, '', 'wrong');
      got.push(t.word.id);
    }
    const order = Object.keys(s.words);
    expect(order.indexOf(got[0])).toBeLessThan(10);
    expect(s.forge!.stoneAsked).toHaveLength(REFORGE.recent);
  });

  it('written right it counts as a review; wrong, or right only by the player\'s own word, it does not', () => {
    const s = player(30);
    const ask = (as: 'right' | 'near' | 'mine' | 'wrong') => {
      const t = stoneTask(s, makeRng(2))!, before = s.words[t.word.id].due;
      expect(usesWord(t.whole.answer, t.word)).toBe(true);
      const said = stoneWritten(s, t, t.whole.answer, as);
      expect(s.words[t.word.id].due !== before || !!s.words[t.word.id].retired).toBe(said);
      return said;
    };
    expect(ask('right')).toBe(true);
    expect(ask('near')).toBe(true);
    expect(ask('mine')).toBe(false);
    expect(ask('wrong')).toBe(false);
    // Another way to say it, without the word itself: right, but no review of the word.
    const t = stoneTask(s, makeRng(3))!;
    expect(stoneWritten(s, t, 'Guten Tag.', 'right')).toBe(false);
    // The three kinds of sentence take turns, here as in fights.
    expect(String(s.flags.wholeDone).split('|').reduce((n, x) => n + Number(x), 0)).toBe(5);
  });

  it('a level set by hand, with no word met, still gets a sentence', () => {
    expect(stoneTask(player(17, []), makeRng(1))).toBeTruthy();
  });
});

describe('怎么判', () => {
  const task = (answer: string, zh: string, more: Partial<StoneTask['whole']> = {}): StoneTask => ({ word: WORDS.find((w) => w.de === 'Tisch')!, whole: { kind: 'zh', answer, zh, cues: [], all: [], ...more } });
  const t = task('Ich kaufe heute einen Tisch.', '我今天买一张桌子。');

  it('right, a slip, wrong', () => {
    expect(readStone(t, 'Ich kaufe heute einen Tisch.').read).toBe('right');
    expect(readStone(t, 'heute kaufe ich einen tisch').read).toBe('right');
    expect(readStone(t, 'Ich kaufe heute ein Tisch.').read).toBe('near');
    expect(readStone(t, 'Ich heute einen Tisch kaufe.').read).not.toBe('right');
    expect(readStone(t, '').read).toBe('wrong');
  });

  it('ae, oe, ue and ss are no mistakes', () => {
    const u = task('Die Tür ist groß.', '门很大。');
    expect(readStone(u, 'die tuer ist gross').read).toBe('right');
  });

  it('knows the words of its sentence, for the AI to spell them right', () => {
    expect(stoneWords(t).map((w) => w.de)).toEqual(expect.arrayContaining(['kaufen', 'heute', 'Tisch']));
  });

  it('the given connector and opening have to be used', () => {
    const w = task('Ich bleibe zu Hause, weil ich müde bin.', '我待在家里，因为我累了。', { kind: 'conj', conj: 'weil' });
    expect(readStone(w, 'Ich bleibe zu Hause, weil ich müde bin.').read).toBe('right');
    expect(readStone(w, 'Ich bleibe zu Hause, denn ich bin müde.').read).not.toBe('right');
  });
});

describe('旧存档', () => {
  it('a save without any of this loads and plays as before', () => {
    const s = player(40);
    s.forge = { orangePity: 12, redPity: 3 };
    expect(stones(s)).toBe(0);
    expect(waiting(s)).toBeNull();
    expect(s.forge).toEqual({ orangePity: 12, redPity: 3 });
    expect(rollStone(s, 'dark', () => 0.999)).toBe(true);
    expect(s.forge).toMatchObject({ orangePity: 12, redPity: 3, stones: 1 });
  });
});
