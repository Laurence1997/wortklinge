import { describe, expect, it } from 'vitest';
import { maxHp, newGame, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { fullForm, WORDS } from '../src/data/words';
import { loadArticlesB1, loadArticlesB2 } from '../src/data/articlesB2';
import { loadPassages } from '../src/data/passages';
import { armourSays, canHint, makeQuestion, mayFix, missesFrom, noteAsk, resolveTurn, startBattle, toFix, type Battle, type LogLine, type Question } from '../src/core/combat';
import { applyLoss, applyWin } from '../src/core/outcomes';
import { BOONS, rollOffer } from '../src/core/boons';
import { extrasOf, extraTurn } from '../src/core/gearask';
import { cashStack, fxOn, gearOnAnswer, gearOnCamp, gearOnWin, HARVEST_CAP, stackMult, stackOf, stackWorth } from '../src/core/gearfx';
import { FX, FX_IDS, fxPay, fxText, giveFx, LINE_KINDS, lineText, MORE_NEAR, rollFx, rollLines, STACK, stackPay, TAUNT } from '../src/core/gearlines';
import { makeItem } from '../src/core/loot';
import { isPattern } from '../src/core/satzmuster';
import { splitOf } from '../src/core/skillPool';
import { flat } from '../src/core/askOrder';
import { resMax } from '../src/core/classes';
import type { Fx, FxId, GearLine, Item, Quality, Slot, Word } from '../src/core/types';

// 游戏设计 九「防具减伤，武器出词条」(Lucas 2026-12-25, 1.0.125).

const w = (de: string): Word => WORDS.find((x) => x.de === de)!;

/** A weapon with exactly these lines. */
const weapon = (slot: Slot, more: { fx?: Fx; lines?: GearLine[]; lv?: number } = {}): Item => ({ ...makeItem(makeRng(4), more.lv ?? 40, 'purple', slot), affixes: [], fx: more.fx, lines: more.lines ?? [], set: undefined, unidentified: undefined }) as Item;

function game(level = 40, ...items: Item[]): GameState {
  const s = newGame('T', 'student');
  s.level = level;
  for (const it of items) s.equipped[it.slot] = it;
  s.hp = maxHp(s);
  return s;
}
const withFx = (id: FxId, lv: 1 | 2 = 1, level = 40) => game(level, weapon('pen', { fx: { id, lv } }));

/** A word the player has written before; `more`: how it stands now. */
function known(s: GameState, x: Word, more: Record<string, unknown> = {}): void {
  s.words[x.id] = { stage: 2, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2, ...more } as never;
}
/** A fight in the field; `hp`: one that goes on. */
function field(s: GameState, x: Word, hp = 0): Battle {
  const b = startBattle(s, x, makeRng(3));
  b.pluralMon = false;
  b.phase = x.art as never;
  b.trip = true;
  b.intent = { ...b.intent, kind: 'attack', hits: 1 };
  if (hp) b.monster.hp = b.monster.maxHp = hp;
  return b;
}
const typed = (b: Battle, more: Partial<Question> = {}): Question => ({ type: 'typed', prompt: '', focus: '', answer: b.word.de, ...more });
const turn = (s: GameState, b: Battle, q: Question, input: string) => resolveTurn(s, b, 'attack', q, input, makeRng(6), [b]);
const said = (log: LogLine[], x: string) => log.some((l) => l.text.includes(x));

describe('防具的卡片', () => {
  const coat = (level: number, q: Quality): Item => makeItem(makeRng(1), level, q, 'coat');

  it('says what a better coat changes, never the same number twice', () => {
    const Q: Quality[] = ['white', 'green', 'purple', 'orange', 'red'];
    for (let level = 1; level <= 160; level++)
      for (let i = 1; i < Q.length; i++) {
        const x = armourSays(game(level, coat(level, Q[i - 1])), coat(level, Q[i])), n = x.match(/\d+/g)!;
        if (/现在 /.test(x)) expect(n[0], `${level} ${Q[i]}: ${x}`).not.toBe(n[1]);
      }
    expect(armourSays(game(40, coat(40, 'white')), coat(40, 'green'))).toBe('穿上它，答错一次大约掉 22 点血（现在 23 点）');
    expect(armourSays(game(40, coat(40, 'purple')), coat(40, 'purple'))).toMatch(/和现在一样/);
  });

  it('a miss against a monster of your level costs what the card counts with', () => {
    for (const level of [14, 40, 100]) {
      const x = WORDS.filter((y) => y.art && y.lvl <= level && !y.plOnly && !y.tutorial).sort((a, b) => b.lvl - a.lvl)[0];
      const s = game(level, coat(level, 'purple')), full = maxHp(s);
      known(s, x);
      const b = field(s, x, 99999);
      turn(s, b, typed(b), 'zzz');
      expect(Math.ceil(full / (full - s.hp)), x.de).toBe(missesFrom(game(level, coat(level, 'purple'))));
    }
  });
});

describe('小词条', () => {
  it('44 kinds, none of the pairs a boon has or that make no sense, each with its words', () => {
    expect(LINE_KINDS).toHaveLength(44);
    const has = (on: string, get: string) => LINE_KINDS.some((k) => k.on === on && k.get === get);
    for (const on of ['verb', 'due', 'carve', 'whole']) expect(has(on, 'xp'), on).toBe(false);
    expect(has('camp', 'res')).toBe(false);
    expect(has('camp', 'heal')).toBe(false);
    for (const q of ['purple', 'orange', 'red'] as const)
      for (const l of rollLines(makeRng(2), q, 44)) expect(lineText(l)).toMatch(/^.+：.+\d/);
  });

  it('each kind of word sets off its own lines, once a fight; a question with 铭刻 every time', () => {
    const line = (on: GearLine['on']): GearLine => ({ on, get: 'gold', v: 0.5 });
    const paid = (on: GearLine['on'], x: Word, a: Parameters<typeof gearOnAnswer>[2], times = 1) => {
      const s = game(40, weapon('pen', { lines: [line(on)] }));
      known(s, x);
      const b = field(s, x);
      for (let i = 0; i < times; i++) gearOnAnswer(s, b, a, []);
      return gearOnWin(s, b).gold;
    };
    expect(paid('umlaut', w('Tür'), { own: 'die Tür' })).toBeCloseTo(0.5);
    expect(paid('umlaut', w('Tisch'), { own: 'der Tisch' })).toBe(0);
    expect(paid('umlaut', w('Tür'), { own: 'die Tür' }, 3)).toBeCloseTo(0.5);
    const long = WORDS.find((x) => x.pos === 'n' && x.de.length >= 10 && !x.plOnly)!;
    expect(paid('long', long, { own: `der ${long.de}` })).toBeCloseTo(0.5);
    const two = WORDS.find((x) => x.pos === 'n' && !!splitOf(x))!;
    expect(paid('split', two, { own: two.de })).toBeCloseTo(0.5);
    expect(paid('verb', w('trinken'), { own: 'trinke' })).toBeCloseTo(0.5);
    expect(paid('whole', w('Tisch'), { own: 'Tisch', whole: true })).toBeCloseTo(0.5);
    expect(paid('carve', w('Tisch'), { own: 'Tisch', inscribed: true }, 3)).toBeCloseTo(1.5);
  });

  it('言灵 and HP come at once and stop at what fits', () => {
    const s = game(40, weapon('pen', { lines: [{ on: 'verb', get: 'res', v: 1 }, { on: 'verb', get: 'heal', v: 0.1 }] }));
    const b = field(s, w('trinken'));
    b.cfx.res = 0;
    s.hp = maxHp(s) - 2;
    const log: LogLine[] = [];
    gearOnAnswer(s, b, { own: 'trinken' }, log);
    expect(b.cfx.res).toBe(1);
    expect(s.hp).toBe(maxHp(s));
    expect(said(log, '言灵 +1')).toBe(true);
    const full = field(s, w('trinken'));
    full.cfx.res = resMax(s);
    gearOnAnswer(s, full, { own: 'trinken' }, []);
    expect(full.cfx.res).toBe(resMax(s));
  });

  it('half a 碎片 is one every second time', () => {
    const s = game(40, weapon('pen', { lines: [{ on: 'verb', get: 'shard', v: 1 / 2 }] }));
    const got = [1, 2, 3, 4].map(() => {
      const b = field(s, w('trinken'));
      gearOnAnswer(s, b, { own: 'trinken' }, []);
      return gearOnWin(s, b).shards;
    });
    expect(got).toEqual([0, 1, 0, 1]);
  });

  it('nothing without the trip, with a hint, or on a piece nobody has identified', () => {
    const lines: GearLine[] = [{ on: 'verb', get: 'gold', v: 0.5 }];
    const s = game(40, weapon('pen', { lines }));
    known(s, w('trinken'));
    const b = field(s, w('trinken'), 1e6);
    turn(s, b, typed(b, { whispered: true }), 'trinken');
    expect(b.lineHit).toBeUndefined();
    turn(s, b, typed(b), 'trinken');
    expect(b.lineHit).toEqual({ verb: 1 });
    const home = field(s, w('trinken'), 1e6);
    home.trip = false;
    turn(s, home, typed(home), 'trinken');
    expect(home.lineHit).toBeUndefined();
    s.equipped.pen!.unidentified = true;
    expect(gearOnWin(s, b).gold).toBe(0);
  });

  it('篝火抽查 lines pay for a question at the fire', () => {
    const s = game(40, weapon('pen', { lines: [{ on: 'camp', get: 'xp', v: 0.5 }, { on: 'camp', get: 'gold', v: 0.5 }] }));
    const got = gearOnCamp(s);
    expect(got.xp).toBeCloseTo(1.5);
    expect(got.gold).toBeGreaterThan(0);
  });

  it('all of it together pays at most four times one fight', () => {
    const base = (won: Battle['fxWon']) => {
      const s = game(40);
      const x = WORDS.find((y) => y.pos === 'n' && y.lvl >= 38 && y.lvl <= 40)!;
      known(s, x);
      const b = field(s, x);
      b.fxWon = won;
      b.outcome = 'win';
      b.lastKillTyped = true;
      return applyWin(s, b, makeRng(1)).xp;
    };
    const plain = base({});
    expect(plain).toBeGreaterThan(0);
    expect(base({ more: 1.5 }) / plain).toBeCloseTo(2.5, 1);
    expect(base({ more: 1.5, shadow: 0.9, ear: 0.5, note: 1.5, kin: 0.7 }) / plain).toBeCloseTo(HARVEST_CAP, 1);
  });
});

describe('大词条', () => {
  it('nine kinds, all with their words; the same one on two weapons counts once, the higher', () => {
    expect(FX_IDS).toHaveLength(9);
    for (const id of FX_IDS) {
      for (const lv of [1, 2] as const) expect(fxText({ id, lv }).length, id).toBeGreaterThan(15);
      expect(FX[id].teach.length, id).toBeGreaterThanOrEqual(2);
      expect(fxPay(id, 2), id).toBeGreaterThanOrEqual(fxPay(id, 1));
    }
    const s = game(40, weapon('pen', { fx: { id: 'ear', lv: 1 } }), weapon('dict', { fx: { id: 'ear', lv: 2 } }));
    expect(fxOn(s, 'ear')).toBe(2);
    expect(fxOn(s, 'more')).toBe(0);
  });

  it('an old purple weapon gets one for nothing, the same one every time; armour and green get none', () => {
    const old = weapon('pen', { fx: undefined });
    const twin = structuredClone(old);
    giveFx(old);
    giveFx(twin);
    expect(old.fx).toBeTruthy();
    expect(twin.fx).toEqual(old.fx);
    const coat = weapon('coat'), green = { ...weapon('pen'), quality: 'green' } as Item;
    giveFx(coat);
    giveFx(green);
    expect(coat.fx).toBeUndefined();
    expect(green.fx).toBeUndefined();
  });
});

describe('只听', () => {
  const ask = (s: GameState, x: Word, seed = 1): Question => {
    const b = field(s, x);
    return makeQuestion(s, b, 'attack', makeRng(seed));
  };
  it('a word you wrote before comes by ear first: no text, no Chinese, its word swallowed', () => {
    const s = withFx('ear');
    let n = 0;
    for (const x of WORDS.filter((x) => (x.region ?? 1) <= 3 && !x.tutorial).filter((_, i) => i % 5 === 0)) {
      known(s, x);
      const q = ask(s, x);
      if (!q.byEar) continue;
      n++;
      expect(q.listen, x.id).toContain('… mmh …');
      expect(q.focus).toBe('🔊 …');
      expect(q.prompt).not.toContain(q.clozeZh ?? '???');
      expect(flat(q.listen).split(' '), x.id).not.toContain(flat(q.answer));
      const b = field(s, x);
      expect(turn(s, b, q, q.answer!).correct, `${x.id}: ${q.answer}`).toBe(true);
      expect(b.fxWon?.ear).toBeCloseTo(fxPay('ear', 1));
    }
    expect(n).toBeGreaterThan(40);
  });

  it('either article of the right gender and case is right: nobody heard which', () => {
    const s = withFx('ear');
    const x = w('Koffer');
    known(s, x);
    const b = field(s, x);
    const q: Question = { type: 'cloze', clozeMode: 'form', byEar: true, prompt: '', focus: '🔊 …', listen: 'Ich suche … mmh … .', answer: 'meinen Koffer', full: 'Ich suche meinen Koffer.', clozeZh: '我在找我的箱子。' };
    const den: Question = { ...q, answer: 'den Koffer', full: 'Ich suche den Koffer.', clozeZh: '我在找这个箱子。' };
    expect(turn(s, field(s, x), den, 'einen Koffer').correct).toBe(true);
    expect(turn(s, field(s, x), den, 'der Koffer').correct).toBe(false);
    expect(turn(s, b, { ...den, byEar: undefined, focus: 'Ich suche ___.', listen: undefined }, 'den Koffer').correct).toBe(true);
  });

  it('not for a word never written, not without a voice, not outside the field', () => {
    const s = withFx('ear');
    const x = w('Koffer');
    const never = (b: Battle) => [1, 2, 3, 4, 5].every((i) => !makeQuestion(s, b, 'attack', makeRng(i)).byEar);
    expect(never(field(s, x))).toBe(true);
    known(s, x);
    expect(never(field(s, x))).toBe(false);
    expect(never(Object.assign(field(s, x), { trip: false }))).toBe(true);
    expect(never(Object.assign(field(s, x), { deaf: true }))).toBe(true);
    s.settings.tts = false;
    expect(never(field(s, x))).toBe(true);
  });
});

describe('改一次', () => {
  const x = w('Koffer');
  const setup = (lv: 1 | 2 = 1) => {
    const s = withFx('retry', lv);
    known(s, x);
    return { s, b: field(s, x, 1e6) };
  };
  it('I: the first miss of a fight, II: one of every question; never twice, never an empty answer or a choice', () => {
    const { s, b } = setup();
    const q = typed(b, { withArticle: true, answer: 'der Koffer' });
    expect(mayFix(s, b, q, 'der Kofer')).toBe(true);
    expect(mayFix(s, b, q, 'der Koffer')).toBe(false);
    expect(mayFix(s, b, q, '  ')).toBe(false);
    expect(mayFix(s, b, { ...q, options: ['der', 'die', 'das'] }, 'die')).toBe(false);
    const again = toFix(b, q, 'der Kofer');
    expect(mayFix(s, b, again, 'der Kofffer')).toBe(false);
    expect(mayFix(s, b, typed(b), 'Kofer')).toBe(false); // the fight's one is used
    const two = setup(2);
    toFix(two.b, q, 'der Kofer');
    expect(mayFix(two.s, two.b, typed(two.b), 'Kofer')).toBe(true);
    expect(mayFix(two.s, Object.assign(two.b, { trip: false }), typed(two.b), 'Kofer')).toBe(false);
  });

  it('put right: no hit, the fight goes on, but the word was missed', () => {
    const { s, b } = setup();
    const hp = s.hp, before = structuredClone(s.words[x.id]);
    const r = turn(s, b, toFix(b, typed(b), 'Kofer'), 'Koffer');
    expect(r.correct).toBe(true);
    expect(r.monsterDamage).toBe(0);
    expect(s.hp).toBe(hp);
    expect(b.wrongs).toBe(1);
    expect(b.writeOk ?? 0).toBe(0);
    expect(b.wroteClean).toBeFalsy();
    expect(s.words[x.id].write).toBe(before.write);
    expect(said(r.log, '改一次')).toBe(true);
    expect(b.fxWon?.retry).toBeCloseTo(fxPay('retry', 1));
    expect(b.lineHit).toBeUndefined();
  });

  it('wrong again: one miss, one hit, like any other', () => {
    const { s, b } = setup();
    const r = turn(s, b, toFix(b, typed(b), 'Kofer'), 'Kohfer');
    expect(b.fxWon?.retry).toBeUndefined();
    expect(r.correct).toBe(false);
    expect(r.monsterDamage).toBeGreaterThan(0);
    expect(b.wrongs).toBe(1);
  });

  it('a verification is judged on the first try', () => {
    const { s, b } = setup();
    s.words[x.id].pend = 1;
    b.verify = 'pend';
    const q = typed(b, { withArticle: true, answer: 'der Koffer' });
    turn(s, b, toFix(b, q, 'die Tasche'), 'der Koffer');
    expect(b.cutReady).toBeFalsy();
    expect(s.words[x.id].retired).toBeFalsy();
  });
});

describe('追写', () => {
  const x = w('Koffer');
  const down = (lv: 1 | 2 = 1, level = 40) => {
    const s = withFx('more', lv, level);
    known(s, x);
    const b = field(s, x);
    b.outcome = 'win';
    b.lastKillTyped = true;
    return { s, b };
  };
  const more = (s: GameState, b: Battle, seed = 1) => extrasOf(s, b, makeRng(seed), '', { sound: false }).more;

  it('one whole sentence with its word that the fight has not shown, once', () => {
    const { s, b } = down();
    const q = more(s, b)!;
    expect(q.type).toBe('sentence');
    expect(q.extra).toBe('more');
    expect(q.prompt).toContain('追写');
    (b.shownLines ??= []).push(...[1, 2, 3, 4, 5, 6].map((i) => more(s, b, i)!.answer!.toLowerCase()));
    const hp = s.hp;
    const r = extraTurn(s, b, q, q.answer!);
    expect(r.correct).toBe(true);
    expect(s.hp).toBe(hp);
    expect(b.fxWon?.more).toBeCloseTo(fxPay('more', 1));
    expect(b.wrongs ?? 0).toBe(0);
    expect(more(s, b)).toBeUndefined();
  });

  it('pays with the harvest', () => {
    const plain = down(), rich = down();
    const q = more(rich.s, rich.b)!;
    extraTurn(rich.s, rich.b, q, q.answer!);
    const a = applyWin(plain.s, plain.b, makeRng(1)), z = applyWin(rich.s, rich.b, makeRng(1));
    expect(Math.abs(z.xp - a.xp * (1 + fxPay('more', 1)))).toBeLessThanOrEqual(1.5); // (both are whole numbers)
    expect(z.lines?.join('、')).toContain('追写');
  });

  it('a slip pays half, a miss nothing, and neither is held against the word', () => {
    const slip = down();
    const q = more(slip.s, slip.b)!;
    const words = q.answer!.split(' ');
    const r = extraTurn(slip.s, slip.b, { ...q, read: { as: 'near', notes: [], fix: q.answer } }, words.join(' '));
    expect(r.correct).toBe(true);
    expect(slip.b.fxWon?.more).toBeCloseTo(fxPay('more', 1) * MORE_NEAR);
    expect(slip.b.writeOk ?? 0).toBe(0);
    const miss = down();
    const m = more(miss.s, miss.b)!;
    const before = structuredClone(miss.s.words[x.id]);
    const bad = extraTurn(miss.s, miss.b, m, 'Das ist falsch.');
    expect(bad.correct).toBe(false);
    expect(miss.b.fxWon?.more).toBeUndefined();
    expect(miss.s.words[x.id]).toEqual(before);
    expect(miss.b.wrongs ?? 0).toBe(0);
  });

  it('not without the weapon, of an elite, in a lesson or after a fall; no hint', () => {
    const { s, b } = down();
    const q = more(s, b)!;
    expect(canHint(s, b, 'attack', q)).toBe(false);
    expect(more(s, Object.assign({ ...b }, { elite: { seg: 1 } }) as never)).toBeUndefined();
    expect(more(s, { ...b, tutorial: 'loss' } as never)).toBeUndefined();
    expect(more(s, { ...b, outcome: 'lose' })).toBeUndefined();
    delete s.equipped.pen;
    expect(more(s, b)).toBeUndefined();
  });

  it('most words have a sentence left after an ordinary fight', () => {
    const s = withFx('more', 1, 60);
    const ws = WORDS.filter((y) => (y.region ?? 1) <= 9 && !y.tutorial && !y.erode).filter((_, i) => i % 29 === 0);
    let n = 0;
    for (const y of ws) {
      known(s, y);
      const b = field(s, y);
      const q = makeQuestion(s, b, 'attack', makeRng(2));
      turn(s, b, q, q.answer ?? '');
      b.outcome = 'win';
      if (more(s, b)) n++;
    }
    expect(n / ws.length).toBeGreaterThan(0.6);
  });
});

describe('影读', () => {
  const x = w('Koffer');
  const down = () => {
    const s = withFx('shadow');
    known(s, x);
    const b = field(s, x);
    b.outcome = 'win';
    return { s, b };
  };
  it('the sentence that was just on the paper by ear alone, else one of its own', () => {
    const { s, b } = down();
    const q = extrasOf(s, b, makeRng(1), 'Ich suche meinen Koffer.', { sound: true }).shadow!;
    expect(q.answer).toBe('Ich suche meinen Koffer.');
    expect(q.focus).toBe('🔊 …');
    expect(q.listen).toBe(q.answer);
    expect(extrasOf(s, b, makeRng(1), '', { sound: true }).shadow?.answer).toMatch(/Koffer/);
    expect(extrasOf(s, b, makeRng(1), '', { sound: false }).shadow).toBeUndefined();
  });

  it('written down where nobody can speak: never a sentence that this fight has shown', () => {
    const { s, b } = down();
    const asked = (line = '') => new Set(Array.from({ length: 40 }, (_, i) => extrasOf(s, b, makeRng(i), line, { sound: true, written: true }).shadow?.answer));
    const short = [...asked()] as string[];
    expect(short.length).toBeGreaterThan(1);
    // The one on the paper is not dictated, and the others only as long as they are new.
    noteAsk(b, { type: 'sentence', prompt: '', focus: '', answer: short[0], full: short[0] } as Question, 3, true, short[0]);
    expect(asked(short[0]).has(short[0])).toBe(false);
    for (const x of short) noteAsk(b, { type: 'sentence', prompt: '', focus: '', answer: x, full: x } as Question, 3, true, x);
    expect([...asked(short[0])]).toEqual([undefined]);
  });

  it('said (or written) closely enough it pays, once', () => {
    const { s, b } = down();
    const q = extrasOf(s, b, makeRng(1), 'Ich suche meinen Koffer.', { sound: true }).shadow!;
    expect(extraTurn(s, b, q, '', ['ich suche', 'ich suche meinen koffer']).correct).toBe(true);
    expect(b.fxWon?.shadow).toBeCloseTo(fxPay('shadow', 1));
    expect(extrasOf(s, b, makeRng(1), 'Ich suche meinen Koffer.', { sound: true }).shadow).toBeUndefined();
    const other = down();
    expect(extraTurn(other.s, other.b, q, 'ich weiß nicht').correct).toBe(false);
    expect(other.b.fxWon?.shadow).toBeUndefined();
  });
});

describe('叠写', () => {
  const carve = (s: GameState, b: Battle, times = 1) => {
    for (let i = 0; i < times; i++) gearOnAnswer(s, b, { own: b.word.de, inscribed: true }, []);
  };

  it('a question with 铭刻 written right is a layer, kept from monster to monster, twelve at most', () => {
    const s = withFx('stack');
    carve(s, field(s, w('Tisch')), 2);
    expect(stackOf(s)).toBe(2);
    carve(s, field(s, w('Tür')));
    expect(stackOf(s)).toBe(3);
    gearOnAnswer(s, field(s, w('Tür')), { own: 'die Tür' }, []); // not a 铭刻 one
    expect(stackOf(s)).toBe(3);
    const b = field(s, w('Tür'));
    b.trip = false; // a dungeon, a lesson
    carve(s, b);
    expect(stackOf(s)).toBe(3);
    carve(s, field(s, w('Tür')), 20);
    expect(stackOf(s)).toBe(STACK.max);
  });

  it('every layer is worth more than the one before', () => {
    const step = fxPay('stack', 1);
    expect(stackPay(1, 1)).toBeCloseTo(step);
    expect(stackPay(6, 1)).toBeCloseTo(21 * step);
    expect(stackPay(12, 1)).toBeCloseTo(78 * step);
    expect(stackPay(12, 2)).toBeCloseTo(78 * fxPay('stack', 2));
  });

  it('cashed in it is XP and gold, once', () => {
    const s = withFx('stack');
    s.flags.stackN = 6;
    const { xp, gold } = stackWorth(s), was = [s.xp, s.gold];
    expect(xp).toBeGreaterThan(0);
    expect(cashStack(s)).toMatchObject({ n: 6, xp, gold });
    expect([s.xp - was[0], s.gold - was[1]]).toEqual([xp, gold]);
    expect(stackOf(s)).toBe(0);
    expect(cashStack(s)).toBeNull();
  });

  it('a miss keeps them and hurts more with each', () => {
    const lost = (n: number) => {
      const s = withFx('stack');
      s.flags.stackN = n;
      s.hp = 1e6;
      const b = field(s, w('Tisch'), 1e6);
      b.monster.dmg = 100;
      turn(s, b, typed(b), 'xyz');
      expect(stackOf(s)).toBe(n);
      return 1e6 - s.hp;
    };
    const plain = lost(0);
    expect(plain).toBeGreaterThan(50);
    expect(lost(4) / plain).toBeCloseTo(2, 1);
    expect(lost(8) / plain).toBeCloseTo(3, 1);
    const s = withFx('stack');
    s.flags.stackN = 8;
    expect(stackMult(s)).toBe(3);
  });

  it('a fall loses them; without the weapon they rest', () => {
    const s = withFx('stack');
    s.flags.stackN = 5;
    const pen = s.equipped.pen!;
    s.equipped.pen = undefined;
    expect([stackOf(s), stackMult(s), cashStack(s)]).toEqual([0, 1, null]);
    s.equipped.pen = pen;
    expect(stackOf(s)).toBe(5);
    const b = field(s, w('Tisch'));
    b.outcome = 'lose';
    expect(applyLoss(s, b, { x: 0, y: 0 }).stack).toBe(5);
    expect(stackOf(s)).toBe(0);
  });
});

describe('招惹', () => {
  it('four different boons, still at most two of one group', () => {
    const s = game(40);
    for (let i = 0; i < 40; i++) {
      const o = rollOffer(s, makeRng(i), TAUNT.cards);
      expect(o).toHaveLength(4);
      expect(new Set(o.map((x) => x.id)).size).toBe(4);
      for (const g of new Set(o.map((x) => BOONS[x.id].group))) expect(o.filter((x) => BOONS[x.id].group === g).length).toBeLessThan(3);
      expect(s.trip!.offer).toHaveLength(4);
    }
    expect(rollOffer(s, makeRng(1))).toHaveLength(3);
  });

  it('level II pays for the elite itself; not found before there are elites', () => {
    const paid = (lv: 1 | 2, elite: boolean) => {
      const s = withFx('taunt', lv);
      const b = field(s, w('Tisch'));
      if (elite) b.elite = { scene: 'x', words: ['tisch'], seg: 0, review: false, rule: null } as never;
      return gearOnWin(s, b).xp;
    };
    expect(paid(2, true)).toBeCloseTo(fxPay('taunt', 2));
    expect(paid(1, true)).toBe(0);
    expect(paid(2, false)).toBe(0);
    for (let i = 0; i < 60; i++) expect(rollFx(makeRng(i), 'purple', TAUNT.from - 1)[0].id).not.toBe('taunt');
  });
});

describe('隔空点名、词族、字条', () => {
  const called = (s: GameState, x: Word, seed = 3): Battle => {
    const b = startBattle(s, x, makeRng(seed), { called: fullForm(x) });
    b.trip = true;
    return b;
  };

  it('what you called is the first answer; right, it pays with the harvest and the fight goes on', () => {
    for (const [lv, pay] of [[1, fxPay('call', 1)], [2, fxPay('call', 2)]] as const) {
      const s = withFx('call', lv);
      known(s, w('Koffer'));
      const b = called(s, w('Koffer'));
      b.monster.hp = b.monster.maxHp = 9999;
      const q = makeQuestion(s, b, 'attack', makeRng(1));
      expect(q).toMatchObject({ called: true, type: 'typed', answer: 'der Koffer' });
      const r = turn(s, b, q, b.called!);
      expect(r.correct).toBe(true);
      expect(b.fxWon?.call).toBeCloseTo(pay);
      expect(b.called).toBeUndefined();
      expect(b.outcome).toBeFalsy();
      const next = makeQuestion(s, b, 'attack', makeRng(1));
      expect(next.called).toBeUndefined();
      expect(next.answer).not.toBe('der Koffer');
      expect(gearOnWin(s, b)).toMatchObject({ names: ['隔空点名'] });
    }
  });

  it('a 测试跳过 word called right is retired on the spot, like 「我认识它」', () => {
    const s = withFx('call');
    known(s, w('Koffer'), { placed: 1, correct: 0, read: 0, write: 0 });
    const b = called(s, w('Koffer'));
    expect(b.direct).toBe(true);
    const q = makeQuestion(s, b, 'attack', makeRng(1));
    expect(q).toMatchObject({ called: true, directName: true });
    turn(s, b, q, b.called!);
    expect(b.cutReady).toBe(true);
    expect(s.words.koffer.retired).toBeTruthy();
    expect(b.fxWon?.call).toBeCloseTo(fxPay('call', 1));
  });

  it('comes as itself: no 复数怪, notice, article or 盲听, whose first question is another one', async () => {
    await Promise.all([loadPassages(), loadArticlesB1(), loadArticlesB2()]);
    for (const lv of [20, 45, 100, 130]) {
      const s = withFx('call', 1, lv);
      s.region = Math.min(16, Math.ceil(lv / 10)) as never;
      const pool = WORDS.filter((x) => x.lvl <= lv && x.lvl > lv - 12 && !isPattern(x) && x.pos !== 'phr');
      for (let i = 0; i < 300; i++) {
        const x = pool[i % pool.length];
        known(s, x, i % 5 ? {} : { retired: 1 });
        const b = called(s, x, i);
        expect([b.pluralMon, b.notice, b.letterMon, b.listenMon === 'blind'].some(Boolean), x.de).toBe(false);
        const q = makeQuestion(s, b, 'attack', makeRng(i));
        expect(q.called, x.de).toBe(true);
        expect(turn(s, b, q, b.called ?? fullForm(x)).correct, x.de).toBe(true);
      }
    }
  });

  it('词族 and 字条 pay when the one they are about is beaten, only with the weapon', () => {
    for (const id of ['kin', 'note'] as const) {
      const s = withFx(id), b = field(s, w('Koffer'));
      expect(gearOnWin(s, b).xp).toBe(0);
      if (id === 'kin') b.kin = 'packen';
      else b.noted = true;
      expect(gearOnWin(s, b)).toMatchObject({ xp: fxPay(id, 1), gold: fxPay(id, 1), names: [FX[id].zh] });
      delete s.equipped.pen;
      const other = field(s, w('Koffer'));
      other.kin = 'packen';
      other.noted = true;
      expect(gearOnWin(s, other).xp).toBe(0);
    }
  });
});
