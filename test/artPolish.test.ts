import { describe, expect, it } from 'vitest';
import { spiritSprite } from '../src/game/spiritArt';
import { wordArt, monKind } from '../src/game/monsterArt';
import { DRAWN, DRAWN_PAL } from '../src/data/drawnArt';
import { WORDS } from '../src/data/words';
import { newGame } from '../src/core/state';

// 美术打磨 1.0.33 (Lucas 2026-12-03 按推荐).
describe('言灵怪', () => {
  const abstract = WORDS.filter((w) => !w.look && !DRAWN[w.id] && monKind(w.cat) === 'abstract');

  it('covers the abstract words and draws each one in code', () => {
    expect(abstract.length).toBeGreaterThan(5000);
    for (const w of abstract.slice(0, 400)) {
      const a = wordArt(w);
      expect(a.sheet).toBe('c');
      expect(a.key).toBe(w.id);
    }
  });

  it('is a valid 16×16 sprite in the drawn palette, the same every time', () => {
    for (const w of abstract.slice(0, 300)) {
      const sp = spiritSprite(w.id, w.pos);
      expect(sp).toBe(spiritSprite(w.id, w.pos));
      const rows = sp.split('/');
      expect(rows).toHaveLength(16);
      for (const r of rows) {
        expect(r).toHaveLength(16);
        for (const ch of r) expect(ch === '.' || ch in DRAWN_PAL).toBe(true);
      }
      expect(sp.replace(/[./]/g, '').length).toBeGreaterThan(40); // a body, not a speck
    }
  });

  it('gives different words different looks', () => {
    const looks = new Set(abstract.slice(0, 500).map((w) => spiritSprite(w.id, w.pos)));
    expect(looks.size).toBeGreaterThan(480);
  });

  it('does not depend on the article: same id, any gender, same look', () => {
    const n = abstract.find((w) => w.pos === 'n')!;
    expect(spiritSprite(n.id, 'n')).toBe(spiritSprite(n.id, 'n'));
    expect(wordArt({ ...n, art: 'der' } as typeof n)).toEqual(wordArt({ ...n, art: 'die' } as typeof n));
  });

  it('leaves own looks and drawn nouns alone', () => {
    const own = WORDS.find((w) => w.look)!;
    expect(wordArt(own).sheet).not.toBe('c');
    const drawn = WORDS.find((w) => DRAWN[w.id])!;
    expect(wordArt(drawn).key).toBe(drawn.id);
  });
});

describe('减少动效', () => {
  it('is off for new characters and is only a setting (no save change needed)', () => {
    const s = newGame('T', 'student');
    expect(s.settings.lessMotion).toBeUndefined();
  });
});
