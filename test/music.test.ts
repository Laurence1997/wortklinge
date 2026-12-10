import { describe, expect, it } from 'vitest';
import { allTracks, battleTracks, mapTracks, normalBattleTracks, REGION_BATTLE, REGION_TRACKS, SFX_FILES, TRACKS } from '../src/game/music';

describe('1.0.72 music files', () => {
  it('every track and sound effect in the tables exists in public/', () => {
    const have = Object.keys(import.meta.glob(['../public/music/*.ogg', '../public/sfx/*.ogg'], { query: '?url' }));
    for (const t of allTracks()) expect(have, t).toContain(`../public/music/${t}.ogg`);
    for (const f of SFX_FILES) expect(have, f).toContain(`../public/sfx/${f}.ogg`);
  });
  it('each daily region has two different calm map tracks and two lively fight tracks (1.0.96 对调)', () => {
    for (let r = 1; r <= 16; r++) {
      const [a, b] = REGION_TRACKS[r];
      expect(a).not.toBe(b);
      const [c, d] = REGION_BATTLE[r];
      expect(c).not.toBe(d);
      expect(c[0], `region ${r}`).toBe(d[0]);
      // a fight never plays one of the map's calm tracks
      for (const t of REGION_BATTLE[r]) expect(Object.values(REGION_TRACKS).flat()).not.toContain(t);
    }
  });
  it('dark maps fall back to the 蚀变 / C1 lists', () => {
    expect(mapTracks(false, 3)).toContain('j-catacombs');
    expect(mapTracks(false, 18)).toContain('j-ancient-evil');
    expect(new Set(mapTracks(true, 5)).size).toBe(6);
  });
  it('a region map pool favours its own two', () => {
    for (let r = 1; r <= 16; r++) {
      const pool = mapTracks(true, r);
      expect(new Set(pool).size).toBeGreaterThanOrEqual(4);
      expect(pool.filter((t) => t === REGION_TRACKS[r][0]).length).toBe(3);
    }
  });
  it('normal fights: lively region tunes on daily maps, map music goes on elsewhere', () => {
    expect(normalBattleTracks(true, 1)).toContain('j-grasslands');
    expect(normalBattleTracks(true, 16)!.length).toBeGreaterThanOrEqual(4);
    expect(normalBattleTracks(false, 3)).toBeNull();
    expect(normalBattleTracks(true, 18)).toBeNull();
  });
  it('boss and elite fights have 40 tracks between them (1.0.74), own composer only lightly favoured', () => {
    expect(new Set([...TRACKS.elite, ...TRACKS.boss, ...TRACKS.storyBoss, ...TRACKS.erodedBoss]).size).toBeGreaterThanOrEqual(40);
    const pool = battleTracks('elite', 10);
    expect(pool.filter((t) => t === 'r-battle').length).toBe(2);
    // the region's own composer stays a minority of what an elite fight can play
    const own = battleTracks('elite', 3).filter((t) => t[0] === 'j').length;
    expect(own / battleTracks('elite', 3).length).toBeLessThan(0.25);
  });
  it('story dialogue has its own tracks', () => {
    expect(TRACKS.story.length).toBeGreaterThanOrEqual(3);
  });
});
