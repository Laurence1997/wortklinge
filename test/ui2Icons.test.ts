// UI 2.0 (1.0.81): the pixel icon set stays a clean 12×12 grid on the shared palette.
import { describe, expect, it } from 'vitest';
import { PX_ICONS, PX_PALETTE } from '../src/ui/pixelIcons';

describe('pixel icons', () => {
  it('every icon is 12 rows of 12 known colours', () => {
    for (const [name, rows] of Object.entries(PX_ICONS)) {
      expect(rows.length, name).toBe(12);
      for (const r of rows) {
        expect(r.length, `${name}: ${r}`).toBe(12);
        for (const c of r) expect(c === '.' || c in PX_PALETTE, `${name}: ${c}`).toBe(true);
      }
    }
  });
});
