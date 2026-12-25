import { describe, expect, it } from 'vitest';
import { attack, affixTotal, dmgAffix, maxHp, newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { WORDS } from '../src/data/words';
import { ITEM_TURN, linkPack, resolveTurn, setHeal, setStart, startBattle, TICK_TURN, type Battle, type LogLine, type Question } from '../src/core/combat';
import { applyWin } from '../src/core/outcomes';
import { makeGem } from '../src/core/gems';
import { makeItem } from '../src/core/loot';
import { goalCandidates } from '../src/core/goals';
import { setChange, setDef, setOn, setPiece, setText } from '../src/core/forge';
import { SET, SET_FOUR, setCounts, type SetFour } from '../src/core/sets';
import { stockItem } from '../src/core/shop';
import { UNLOCK_TEXT } from '../src/core/unlocks';
import { AREAS } from '../src/data/world';
import type { Item, Slot } from '../src/core/types';

// 主题套装的加成 (游戏设计 九, 1.0.123): 2 and 4 worn pieces of a region's set. They were written in 0.7 and nothing read them.

const FOUR: Slot[] = ['pen', 'coat', 'dict', 'phones']; // no glasses (they soften a miss) and no amulet (crits)
const NOUNS = WORDS.filter((w) => w.region === 12 && w.pos === 'n' && w.art && !w.plOnly && !w.erode);

/** Pieces of a region's set without affixes of their own, so that only the set shows. */
const piece = (s: GameState, region: number, slot: Slot): Item => ({ ...setPiece(s, region, makeRng(1), 'purple', slot)!, affixes: [] });
function game(region = 0, n = 0): GameState {
  const s = newGame('T', 'student');
  s.level = 115;
  s.region = 12 as never;
  for (const slot of FOUR.slice(0, n)) s.equipped[slot] = piece(s, region, slot);
  s.hp = maxHp(s);
  return s;
}
/** The same gear, out of no set. */
function plain(s: GameState): GameState {
  const p = structuredClone(s);
  for (const it of Object.values(p.equipped)) delete it!.set;
  p.hp = maxHp(p);
  return p;
}

/** A fight that goes on: the monster hits once a turn and does not die. */
function fight(s: GameState, i = 0): Battle {
  const b = startBattle(s, NOUNS[i], makeRng(i + 1));
  b.pluralMon = false;
  b.monster.hp = b.monster.maxHp = 1e6;
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  return b;
}
const typed = (b: Battle, more: Partial<Question> = {}): Question => ({ type: 'typed', prompt: '', focus: '', answer: b.word.de, ...more });
const right = (s: GameState, b: Battle, seed = 3, pack = [b], rt?: 'act') => resolveTurn(s, b, 'attack', typed(b), b.word.de, makeRng(seed), pack, rt);
const wrong = (s: GameState, b: Battle, pack = [b], rt?: 'act', q: Partial<Question> = {}) => {
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  b.wrongStreak = 0; // the monster's own crits stay out of it
  return resolveTurn(s, b, 'attack', typed(b, q), 'zzzz', makeRng(3), pack, rt);
};
/** 即时战: the cast bar runs out. */
const cast = (s: GameState, b: Battle, pack = [b], open?: Question['gram']) => {
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  b.wrongStreak = 0;
  return resolveTurn(s, b, 'item', open ? { ...TICK_TURN, gram: open } : TICK_TURN, '', makeRng(3), pack, 'tick');
};
const regionOf = (eff: SetFour) => AREAS.map((a) => a.region).find((r) => setDef(r)!.four === eff)!;
const said = (r: { log: LogLine[] }, text: string) => r.log.some((l) => l.text.includes(text));

describe('套装 2 件', () => {
  it('each of the four kinds changes the number it names, from the second piece on', () => {
    const damage = game(1, 2), life = game(2, 2), pierce = game(3, 2), miss = game(4, 2);
    expect(attack(damage) / attack(plain(damage))).toBeCloseTo(1.08);
    expect(maxHp(life) / maxHp(plain(life))).toBeCloseTo(1.1, 2);
    expect(affixTotal(pierce, 'pen')).toBeCloseTo(0.04);
    expect(affixTotal(miss, 'wrongDmgReduce')).toBeCloseTo(0.08);
    expect(attack(game(1, 1))).toBe(attack(plain(game(1, 1))));
    expect(setText(1, 2)).toBe('伤害 +8%');
  });

  it('伤害 comes on top of the 30% that affixes stop at', () => {
    const s = game(1, 2);
    for (const slot of ['pen', 'coat'] as Slot[]) s.equipped[slot]!.affixes = [{ key: 'dmg', value: 0.2 }];
    expect(dmgAffix(s)).toBeCloseTo(0.38);
  });

  it('two sets at once both count; in the rift none does', () => {
    const s = game(1, 2);
    s.equipped.dict = piece(s, 3, 'dict');
    s.equipped.phones = piece(s, 3, 'phones');
    expect(setCounts(s)).toEqual({ 1: 2, 3: 2 });
    expect(dmgAffix(s)).toBeCloseTo(0.08);
    expect(affixTotal(s, 'pen')).toBeCloseTo(0.04);
    s.rift = { bless: [] } as never;
    expect(setCounts(s)).toEqual({});
    expect(dmgAffix(s)).toBe(0);
  });
});

describe('套装 4 件', () => {
  it('答错时连击减半: in turns and in 即时战, only from the fourth piece on', () => {
    for (const rt of [undefined, 'act'] as const) {
      const s = game(regionOf('comboHalf'), 4);
      s.combo = 21;
      const r = wrong(s, fight(s), undefined, rt);
      expect(s.combo).toBe(10);
      expect(said(r, '连击只减半（10）')).toBe(true);
      const three = game(regionOf('comboHalf'), 3);
      three.combo = 21;
      wrong(three, fight(three), undefined, rt);
      expect(three.combo).toBe(0);
    }
  });

  it('每打倒一只怪回 8% 生命: each one of a pack, an elite once', () => {
    const s = game(regionOf('killHeal'), 4);
    const max = maxHp(s);
    s.hp = Math.round(max / 2);
    const b = fight(s);
    b.monster.hp = 1;
    b.writeOk = 1;
    b.wrote = true;
    const r = right(s, b);
    expect(r.outcome).toBe('win');
    expect(s.hp - Math.round(max / 2)).toBe(Math.round(max * SET.heal));
    expect(said(r, setDef(regionOf('killHeal'))!.zh)).toBe(true);

    const heals = (kills: Battle[]) => {
      s.hp = 100;
      setHeal(s, kills, []);
      return Math.round((100 * (s.hp - 100)) / max);
    };
    expect(heals([b, fight(s, 1)])).toBe(16);
    const elite = { ...fight(s), elite: { scene: '', words: ['a', 'b', 'c'], seg: 0, review: false, rule: null } } as unknown as Battle;
    expect(heals([elite])).toBe(0);
    elite.elite!.seg = 2;
    expect(heals([elite])).toBe(8);
    s.hp = 0;
    setHeal(s, [b], []);
    expect(s.hp).toBe(0); // it brings nobody back
  });

  it('打字答对暴击率 +10%', () => {
    const crits = (s: GameState) => {
      let n = 0;
      for (let i = 0; i < 1500; i++) {
        const b = fight(s);
        b.kind = 'shadow';
        b.firstCorrectDone = true;
        s.cfx = undefined as never;
        b.cfx = { res: 0, run: 0, critReady: false, calmUsed: false };
        s.flags.wortgewalt = 0;
        s.combo = 0;
        if (right(s, b, i + 1).crit) n += 1;
      }
      return n / 1500;
    };
    const s = game(regionOf('typedCrit'), 4);
    const more = crits(s) - crits(plain(s));
    expect(more).toBeGreaterThan(0.07);
    expect(more).toBeLessThan(0.13);
  });

  it('每场第一次答错不扣血: once a fight, for everything that hits you for that miss', () => {
    const s = game(regionOf('firstMissFree'), 4);
    const pack = [fight(s), fight(s, 1)];
    linkPack(pack);
    for (const b of pack) (b.monster.hp = 1e6), (b.intent = { ...b.intent, kind: 'attack', hits: 2 });
    const [b] = pack;
    s.combo = 9;
    const first = wrong(s, b, pack);
    expect(first).toMatchObject({ monsterDamage: 0, guarded: true });
    expect(first.log.filter((l) => l.text.includes('这次答错不扣血'))).toHaveLength(1);
    expect(s.combo).toBe(0); // only the HP is safe
    const second = wrong(s, b, pack);
    expect(second.monsterDamage).toBeGreaterThan(0);
    expect(second.guarded).toBe(false);
    expect(wrong(s, fight(s)).monsterDamage).toBe(0); // the next fight has its own
  });

  it('每场第一次答错不扣血: a right answer, 稳住 or a monster that only talks does not use it up', () => {
    const s = game(regionOf('firstMissFree'), 4);
    const b = fight(s);
    right(s, b);
    b.cfx.guard = 1;
    expect(said(wrong(s, b), '稳住护着你')).toBe(true);
    b.intent = { ...b.intent, kind: 'wait', layers: [] } as never;
    expect(resolveTurn(s, b, 'attack', typed(b), 'zzzz', makeRng(3)).guarded).toBe(false);
    expect(b.fx.setSpared).toBeUndefined();
    expect(wrong(s, b).monsterDamage).toBe(0);
    expect(b.fx.setSpared).toBe(true);
  });

  it('每场开打时言灵 +1, up to the most you can hold', () => {
    const s = game(regionOf('startRes'), 4);
    const b = fight(s);
    b.cfx.res = 0;
    expect(setStart(s, b)).toContain('言灵 +1');
    expect(b.cfx.res).toBe(1);
    b.cfx.res = 5;
    expect(setStart(s, b)).toBe('');
    expect(b.cfx.res).toBe(5);
    const p = plain(s), c = fight(p);
    c.cfx.res = 0;
    expect(setStart(p, c)).toBe('');
    expect(c.cfx.res).toBe(0);
  });

  it('打怪的金币 +15%', () => {
    const gold = (s: GameState) => {
      const b = fight(s);
      b.outcome = 'win';
      return applyWin(s, b, makeRng(5)).gold;
    };
    const s = game(regionOf('goldUp'), 4);
    expect(gold(s) / gold(plain(s))).toBeCloseTo(1.15, 1);
    expect(setOn(s, 'goldUp')).toBe(setDef(regionOf('goldUp'))!.zh);
    expect(setOn(plain(s), 'goldUp')).toBe('');
  });
});

// 即时战 (81 级起默认): the hit that lands when the cast bar runs out follows a miss like any other. Until 1.0.123 it counted
// as after a right answer: glasses, 守心, 稳住 and the rest did nothing there.
describe('即时战: what softens a miss works when the cast lands', () => {
  const share = (s: GameState, b = fight(s)) => cast(s, b).monsterDamage / maxHp(s);

  it('眼镜, the affix, 守心 and the set, with or without an answer', () => {
    const bare = share(game());
    const s = game();
    s.equipped.glasses = { ...makeItem(makeRng(1), 115, 'purple', 'glasses'), affixes: [{ key: 'wrongDmgReduce', value: 0.08 }] };
    const less = 1 - 0.08 - s.equipped.glasses.main;
    expect(share(s) / bare).toBeCloseTo(less, 1);
    const b = fight(s);
    wrong(s, b, undefined, 'act');
    expect(share(s, b) / bare).toBeCloseTo(less, 1);
    const set = game(4, 2);
    expect(share(set) / share(plain(set))).toBeCloseTo(0.92, 1);
    const t = game();
    (t.talents as unknown as { shared: Record<string, number> }).shared = { shoushi: 1 };
    expect(share(t) / bare).toBeCloseTo(0.8, 1);
  });

  it('答对了: the cast misses, and nothing is used up', () => {
    const s = game(regionOf('firstMissFree'), 4);
    const b = fight(s);
    b.cfx.guard = 1;
    right(s, b, 3, [b], 'act');
    expect(cast(s, b)).toMatchObject({ monsterDamage: 0, parried: true, guarded: false });
    expect(b.cfx.guard).toBe(1);
    expect(b.fx.setSpared).toBeUndefined();
  });

  it('稳住 takes the hit of the miss it covered, and a cast that ran out like a miss: one each', () => {
    const s = game();
    const b = fight(s);
    b.cfx.guard = 2;
    s.combo = 7;
    wrong(s, b, undefined, 'act');
    expect(b.cfx.guard).toBe(1);
    expect(s.combo).toBe(7);
    expect(cast(s, b)).toMatchObject({ monsterDamage: 0, guarded: true });
    expect(b.cfx.guard).toBe(1);
    expect(cast(s, b).monsterDamage).toBe(0); // no answer at all this time
    expect(b.cfx.guard).toBe(0);
    expect(cast(s, b).monsterDamage).toBeGreaterThan(0);
  });

  it('套装「每场第一次答错不扣血」: once, whether you answered wrong or not at all', () => {
    const s = game(regionOf('firstMissFree'), 4);
    for (const answer of [true, false]) {
      const b = fight(s);
      if (answer) wrong(s, b, undefined, 'act');
      expect(cast(s, b).monsterDamage).toBe(0);
      expect(cast(s, b).monsterDamage).toBeGreaterThan(0);
    }
  });

  it('言石减伤: for the grammar you missed, or the one still open', () => {
    const s = game();
    s.equipped.pen = { ...makeItem(makeRng(1), 115, 'purple', 'pen'), affixes: [], gem: { ...makeGem('kein', makeRng(1)), kind: 'guard' } };
    const gram = { sys: 'kein', prompt: '', focus: '', answer: 'keinen' } as unknown as Question['gram'];
    const full = cast(s, fight(s)).monsterDamage;
    expect(cast(s, fight(s), undefined, gram).monsterDamage).toBeLessThan(full);
    const b = fight(s);
    wrong(s, b, undefined, 'act', { type: 'grammar', gram });
    expect(cast(s, b).monsterDamage).toBeLessThan(full);
    expect(cast(s, b).monsterDamage).toBe(full); // the next cast is about something else
  });

  it('Sicher ist sicher halves the first landed hit, a backfired 俚语 makes it heavier, both once', () => {
    const s = game();
    const full = cast(s, fight(s)).monsterDamage;
    const b = fight(s);
    b.fx.charm = { used: [], firstWrongHalf: true };
    expect(cast(s, b).monsterDamage / full).toBeCloseTo(0.5, 1);
    expect(cast(s, b).monsterDamage).toBe(full);
    b.fx.charm = { used: [], backfire: true };
    expect(cast(s, b).monsterDamage / full).toBeCloseTo(1.5, 1);
    expect(cast(s, b).monsterDamage).toBe(full);
  });

  it('shouting a charm in a turn fight is no miss: nothing softens that hit, nothing is used up', () => {
    const s = game(regionOf('firstMissFree'), 4);
    const b = fight(s);
    expect(resolveTurn(s, b, 'item', ITEM_TURN, '', makeRng(3)).monsterDamage).toBeGreaterThan(0);
    expect(b.fx.setSpared).toBeUndefined();
  });
});

describe('套装: what the game says about them', () => {
  it('every region with a map has a set, and its two lines name what it gives', () => {
    for (const { region } of AREAS) {
      expect(setText(region, 2)).toMatch(/\d%$/);
      expect(Object.values(SET_FOUR)).toContain(setText(region, 4));
    }
    expect(SET_FOUR.killHeal).toBe('每打倒一只怪回 8% 生命');
    expect(SET_FOUR.goldUp).toBe('打怪的金币 +15%');
  });

  it('putting a piece on: which bonus opens and which one ends', () => {
    const s = game(9, 3);
    const zh = setDef(9)!.zh;
    expect(setChange(s, piece(s, 9, 'phones'))).toEqual({ opens: [`「${zh}」4 件：打字答对暴击率 +10%`], ends: [] });
    expect(setChange(s, piece(s, 9, 'pen'))).toEqual({ opens: [], ends: [] }); // the same count
    expect(setChange(game(9, 2), piece(s, 12, 'pen')).ends).toEqual([`「${zh}」2 件：伤害 +8%`]);
  });

  it('差一点: says what the bonus is, and only when the piece is to be had', () => {
    const s = game(12, 1);
    s.level = 112;
    const hint = () => goalCandidates(s).filter((g) => g.kind === 'set').map((g) => g.text);
    expect(hint()).toEqual([`「${setDef(12)!.zh}」再穿 1 件，就开 2 件奖励：答错时受到伤害 −8%。这里的精英宝箱会出。`]);
    s.equipped = { pen: piece(s, 9, 'pen') }; // region 9's chests are behind you
    expect(hint()).toEqual([]);
    const coat = piece(s, 9, 'coat');
    s.bag.push(piece(s, 9, 'pen')); // the same slot adds no piece
    expect(hint()).toEqual([]);
    s.bag.push(coat);
    expect(hint()).toEqual([`穿上背包里的「${coat.name}」，就开 2 件奖励：伤害 +8%。`]);
  });

  it('101 级 opens with it', () => {
    expect(UNLOCK_TEXT[101][0]).toMatch(/^主题套装：/);
  });
});

it('货架减半: one piece in 25 on the shelf is purple (8 in 100 before 1.0.123)', () => {
  const s = game();
  const rng = makeRng(7);
  let purple = 0;
  for (let i = 0; i < 20000; i++) if (stockItem(s, rng, {}).quality === 'purple') purple += 1;
  expect(purple / 20000).toBeGreaterThan(0.034);
  expect(purple / 20000).toBeLessThan(0.046);
});
