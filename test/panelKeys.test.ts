// 界面减法版 (1.0.108): the scene panel's letters are fixed, one per kind of thing.
import { describe, expect, it } from 'vitest';
import { giveKeys, THING_KEY } from '../src/game/panelKeys';

describe('scene panel letters', () => {
  it('gives every kind its own letter, clear of the map and menu keys', () => {
    const letters = Object.values(THING_KEY);
    expect(new Set(letters).size).toBe(letters.length);
    // 1–9 fight, M big map, P folds the panel, WASD walk; C I B N T J H open menu pages. G is shared on purpose.
    for (const k of 'MPWASDCIBNTJH') expect(letters, k).not.toContain(k);
  });

  it('keeps a letter whatever else the camp shows', () => {
    const lv9 = giveKeys(['fire', 'keeper', 'today', 'mail']);
    const lv72 = giveKeys(['fire', 'keeper', 'examiner', 'people', 'today', 'mail', 'ai', undefined, 'rift', 'gram', 'way']);
    expect(lv9[2]).toBe('K');
    expect(lv72[4]).toBe('K');
    expect(lv72[7]).toBe('');
  });

  it('lets only the first of a kind have the letter', () => {
    expect(giveKeys(['event', 'event', 'people'])).toEqual(['O', '', 'Z']);
  });
});
