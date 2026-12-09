import { describe, expect, it } from 'vitest';
import { allTracks, mapTracks, REGION_TRACKS, SFX_FILES } from '../src/game/music';

describe('1.0.70 music files', () => {
  it('every track and sound effect in the tables exists in public/', () => {
    const have = Object.keys(import.meta.glob(['../public/music/*.ogg', '../public/sfx/*.ogg'], { query: '?url' }));
    for (const t of allTracks()) expect(have, t).toContain(`../public/music/${t}.ogg`);
    for (const f of SFX_FILES) expect(have, f).toContain(`../public/sfx/${f}.ogg`);
  });
  it('each daily region has two tracks by one composer', () => {
    for (let r = 1; r <= 16; r++) {
      const [a, b] = REGION_TRACKS[r];
      expect(a[0], `region ${r}`).toBe(b[0]);
      expect(a).not.toBe(b);
    }
  });
  it('dark maps fall back to the 蚀变 / C1 lists', () => {
    expect(mapTracks(false, 3)).toContain('j-catacombs');
    expect(mapTracks(false, 18)).toContain('j-ancient-evil');
    expect(mapTracks(true, 5)).toEqual(REGION_TRACKS[5]);
  });
});
