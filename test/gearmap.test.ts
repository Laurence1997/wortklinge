import { describe, expect, it } from 'vitest';
import { newGame, now, type GameState } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { articlesOf } from '../src/core/bothRight';
import { showsWord } from '../src/core/cloze';
import { calledBy, kinOf, known as knows, noteOf, type OnMap } from '../src/core/gearmap';
import { NOTE_CHANCE } from '../src/core/gearlines';
import { findUse } from '../src/core/journal';
import { makeItem } from '../src/core/loot';
import { isPattern } from '../src/core/satzmuster';
import { eligible } from '../src/core/spawn';
import { LEX_REL } from '../src/data/lexicon';
import { hasArticleQuestion, WORD_BY_ID, WORDS } from '../src/data/words';
import type { FxId, Word } from '../src/core/types';

// The 大词条 of a weapon that work out on the map (1.0.125; 游戏设计 九「防具减伤，武器出词条」): 隔空点名, 词族, 字条.

const w = (de: string): Word => WORDS.find((x) => x.de === de)!;
const on = (x: Word, more: Partial<OnMap> = {}): OnMap => ({ word: x, ...more });

function game(level: number, id?: FxId, lv: 1 | 2 = 1): GameState {
  const s = newGame('T', 'student');
  s.level = level;
  s.region = 16 as never;
  if (id) s.equipped.pen = { ...makeItem(makeRng(4), 40, 'purple', 'pen'), affixes: [], lines: [], fx: { id, lv } };
  return s;
}
/** Written before; `more`: how it stands now. */
function known(s: GameState, x: Word, more: Record<string, unknown> = {}): void {
  s.words[x.id] = { stage: 2, due: now(s) + 864e5, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 2, ...more } as never;
}

describe('认识的怪', () => {
  it('a word you have met, 蚀变 ones too, and nothing that does something of its own', () => {
    const s = game(20), x = w('Koffer');
    expect(knows(s, on(x))).toBe(false);
    known(s, x);
    expect(knows(s, on(x))).toBe(true);
    const eaten = WORDS.find((y) => y.erode)!;
    known(s, eaten);
    expect(knows(s, on(eaten))).toBe(true);
    for (const no of [{ isEcho: true }, { scripted: 'x' }, { elite: {} }, { phrase: 'x' }, { challenge: true }, { red: true }, { opinion: true }] as Array<Partial<OnMap>>) expect(knows(s, on(x, no)), JSON.stringify(no)).toBe(false);
    const line = WORDS.find(isPattern)!;
    known(s, line);
    expect(knows(s, on(line))).toBe(false);
  });
});

describe('隔空点名', () => {
  const near = ['Koffer', 'Fenster', 'öffnen'].map((x) => on(w(x)));

  it('its name brings it, a noun with its article; ae/oe/ue and capitals do not matter', () => {
    expect(calledBy('der Koffer', near).m).toBe(near[0]);
    expect(calledBy('das fenster', near).m).toBe(near[1]);
    expect(calledBy('öffnen', near).m).toBe(near[2]);
    expect(calledBy('oeffnen', near).m).toBe(near[2]);
  });

  it('the nearest comes when two answer to one name', () => {
    const two = [on(w('Koffer')), on(w('Koffer'))];
    expect(calledBy('der Koffer', two).m).toBe(two[0]);
  });

  it('only the way it was written: another try', () => {
    expect(calledBy('Koffer', near)).toEqual({ say: '名词要带上冠词 der / die / das', again: true });
    // A word with the same meaning is no mistake either.
    const open = w('öffnen'), same = w('aufmachen');
    expect(open.zh && same.zh).toBeTruthy();
    const r = calledBy('aufmachen', near);
    expect(r.m).toBeUndefined();
    expect(r.again).toBe(true);
  });

  it('a mistake: nobody comes, and it says no name', () => {
    expect(calledBy('das Koffer', near)).toEqual({ say: '没人应：名字对，冠词不对' });
    expect(calledBy('der Kofer', near)).toEqual({ say: '没人应：差一个字母' });
    expect(calledBy('die Tür', near)).toEqual({ say: '没人应' });
    expect(calledBy('', near).m).toBeUndefined();
    for (const x of ['das Koffer', 'der Kofer', 'offnen', 'die Tür']) expect(calledBy(x, near).say).not.toMatch(/Koffer|Fenster|öffnen/);
  });

  it('every word of the game that can be called answers to its own name', () => {
    const deaf = WORDS.filter((x) => !isPattern(x) && x.family !== 'truhe').filter((x) => {
      const m = on(x), name = hasArticleQuestion(x) ? `${articlesOf(x)[0]} ${x.de}` : x.de;
      return calledBy(name, [m]).m !== m;
    });
    expect(deaf.map((x) => x.de).slice(0, 5)).toEqual([]);
  });
});

describe('词族', () => {
  it('a word of the same root, one that is due first, then a new one, then one you are learning', () => {
    const s = game(60), x = w('fahren'), t = now(s);
    const all = (LEX_REL[x.id]?.[0] ?? []).map((id) => WORD_BY_ID[id]).filter((y) => y && y.lvl <= 62 && !isPattern(y) && eligible(s, y));
    expect(all.length).toBeGreaterThan(3);
    const [a, b] = all;
    for (const y of all) known(s, y);
    expect(kinOf(s, x, new Set(), makeRng(1))?.kind).toBe('shadow');
    delete s.words[b.id];
    expect(kinOf(s, x, new Set(), makeRng(1))).toEqual({ word: b, kind: 'new' });
    known(s, a, { due: t - 1000 });
    expect(kinOf(s, x, new Set(), makeRng(1))?.word).toBe(a);
    // One that stands on the map already does not come twice.
    expect(kinOf(s, x, new Set([a.id]), makeRng(1))?.word).toBe(b);
    expect(kinOf(s, x, new Set(all.map((y) => y.id)), makeRng(1))).toBeNull();
  });

  it('never far above you, never itself, never one that is done or comes back another day', () => {
    for (const lv of [5, 14, 30, 60, 100]) {
      const s = game(lv), rng = makeRng(lv);
      for (const y of WORDS) if (y.lvl < lv && rng() < 0.7) known(s, y, rng() < 0.3 ? { retired: now(s) } : {});
      for (const x of WORDS) {
        if (x.lvl > lv + 1 || rng() < 0.6) continue;
        const k = kinOf(s, x, new Set(), rng);
        if (!k) continue;
        expect(k.word.id).not.toBe(x.id);
        expect(k.word.lvl).toBeLessThanOrEqual(lv + 2);
        expect(LEX_REL[x.id][0]).toContain(k.word.id);
        expect(isPattern(k.word)).toBe(false);
        expect(s.words[k.word.id]?.retired).toBeUndefined();
        expect(k.kind === 'new').toBe(!s.words[k.word.id]);
      }
    }
  });

  it('a word without relatives brings nobody', () => {
    const alone = WORDS.find((x) => !LEX_REL[x.id]?.[0]?.length)!;
    expect(kinOf(game(200), alone, new Set(), makeRng(1))).toBeNull();
  });
});

describe('字条', () => {
  /** The first number decides whether one falls. */
  const falls = (seed: number) => {
    const r = makeRng(seed);
    let n = 0;
    return () => (n++ ? r() : 0);
  };
  const scene = (s: GameState, ...de: string[]) =>
    de.map((x) => {
      known(s, w(x));
      return on(w(x));
    });

  it('a sentence with a gap for one of the monsters here; the gap is its word, nothing gives it away', () => {
    const s = game(20, 'note');
    const here = scene(s, 'Koffer', 'Fenster', 'öffnen');
    const seen = new Set<OnMap>();
    for (let i = 0; i < 40; i++) {
      const n = noteOf(s, here, falls(i))!;
      seen.add(n.m);
      expect(n.shown).toContain('___');
      expect(n.zh).toBeTruthy();
      for (const m of here) expect(showsWord(m.word, n.shown) || findUse(n.shown, m.word), n.shown).toBeFalsy();
      expect(findUse(n.full, n.m.word), n.full).toBeTruthy();
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('only with the weapon, now and then, and with two names to choose from', () => {
    const s = game(20, 'note');
    const here = scene(s, 'Koffer', 'Fenster');
    expect(noteOf(s, here, () => NOTE_CHANCE[0])).toBeNull();
    expect(noteOf(s, here.slice(0, 1), falls(1))).toBeNull();
    // One you have never met has no name over its head: nothing to choose from.
    delete s.words[w('Fenster').id];
    expect(noteOf(s, here, falls(1))).toBeNull();
    known(s, w('Fenster'));
    delete s.equipped.pen;
    expect(noteOf(s, here, falls(1))).toBeNull();
    s.equipped.pen = { ...makeItem(makeRng(4), 40, 'purple', 'pen'), affixes: [], lines: [], fx: { id: 'note', lv: 2 } };
    expect(noteOf(s, here, () => (NOTE_CHANCE[0] + NOTE_CHANCE[1]) / 2)).not.toBeNull();
  });

  it('gives no help with a word that waits for its 斩杀 check', () => {
    const s = game(20, 'note');
    const here = scene(s, 'Koffer', 'Fenster');
    known(s, w('Koffer'), { pend: now(s) - 2 * 864e5 });
    for (let i = 0; i < 20; i++) expect(noteOf(s, here, falls(i))?.m).not.toBe(here[0]);
  });

  it('nearly every scene of known words has one', () => {
    for (const lv of [8, 25, 60, 110]) {
      const s = game(lv, 'note'), rng = makeRng(lv);
      const pool = WORDS.filter((x) => x.lvl <= lv && x.lvl > lv - 8 && !isPattern(x) && x.family !== 'truhe' && x.pos !== 'phr');
      for (const x of pool) known(s, x);
      let got = 0;
      for (let i = 0; i < 100; i++) {
        const here = [0, 1, 2, 3].map(() => on(pool[Math.floor(rng() * pool.length)]));
        if (noteOf(s, here, falls(i))) got++;
      }
      expect(got, `${lv}`).toBeGreaterThan(90);
    }
  });
});
