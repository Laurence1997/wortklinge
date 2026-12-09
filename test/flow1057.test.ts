import { describe, expect, it } from 'vitest';
import { BOSS_QUESTIONS } from '../src/data/boss';
import { normalize } from '../src/core/grading';
import { distractors } from '../src/core/combat';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import { makeRng } from '../src/core/rng';

const q = (id: string) => BOSS_QUESTIONS.find((x) => x.id === id)!;
const ok = (id: string, a: string) => q(id).accept.some((re) => re.test(normalize(a)));

describe('1.0.57 首领问答不认光秃秃的 Ja (试玩 12-04)', () => {
  it('spell needs 3+ single letters', () => {
    expect(ok('spell', 'Ja.')).toBe(false);
    expect(ok('spell', 'T E S T A')).toBe(true);
    expect(ok('spell', 'T-E-S-T-A')).toBe(true);
  });
  it('siblings and languages want more than Ja / Nein', () => {
    expect(ok('siblings', 'Ja.')).toBe(false);
    expect(ok('siblings', 'Ja, ich habe einen Bruder.')).toBe(true);
    expect(ok('siblings', 'Nein, ich bin Einzelkind.')).toBe(true);
    expect(ok('lang', 'Ja.')).toBe(false);
    expect(ok('lang', 'Ja, ein bisschen.')).toBe(true);
  });
});

describe('1.0.57 干扰项按等级挑', () => {
  it('a level-1 noun gets wrong options within ±10 levels', () => {
    const w = WORDS.find((x) => x.lvl === 1 && x.pos === 'n' && x.art === 'das')!;
    const rng = makeRng(7);
    for (let i = 0; i < 20; i++)
      for (const de of distractors(rng, w, 'de', 2)) {
        const x = WORDS.find((y) => y.de === de && y.art === w.art)!;
        expect(Math.abs(x.lvl - w.lvl), de).toBeLessThanOrEqual(10);
      }
    expect(WORD_BY_ID[w.id]).toBeTruthy();
  });
});
