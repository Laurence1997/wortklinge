// 背景音乐曲目表 (游戏设计 十三「音频」, Lucas 2026-12-09 选方案 1「混合」, 1.0.72).
// All tracks are CC0 files in public/music/ (64 kbps ogg, loudness −18 LUFS); credits in public/music/CREDITS.txt.
// 1.0.96: daily maps play calm tracks, normal fights in daily regions the lively region tunes (see below).

/** Daily (bright) maps: two calm tracks each, played in turn with a rest in between (Lucas 12-10「地图的音乐不是
 *  舒缓的」「音乐速度有点快」→ 选 1 对调, 1.0.96). Slow, sparse pieces only (piano, strings, soft ambient): the
 *  Junkala Calm pack, cynicmusic's slow ones, plus 22 CC0 tracks from other OpenGameArt artists (files m-*.ogg, see
 *  CREDITS.txt). Picked by measured note density (≤ ~3 onsets/s; the old map tunes ran up to 6). */
export const REGION_TRACKS: Record<number, [string, string]> = {
  1: ['j-home-town', 'm-peaceful-town'], // 余烬营地
  2: ['m-quaint-town', 'j-childhood-friends'], // 面包集市
  3: ['m-daisy', 'j-summer-memories'], // 铁轨镇
  4: ['c-calm-piano', 'j-peaceful-days'], // 租屋城
  5: ['m-hot-springs-town', 'j-sand-castles'], // 泉疗镇
  6: ['m-seaside-village', 'm-sleepy-clouds'], // 雾港
  7: ['m-piano-melody-soft', 'j-innocence'], // 印章城
  8: ['m-quiet-village', 'm-morning-sky'], // 工坊城
  9: ['m-calm-ambient-2', 'm-waiting-ii'], // 电波塔
  10: ['m-softpiano20', 'm-meadow-thoughts'], // 心巷
  11: ['m-tavern', 'm-pianosoft6'], // 议会堡
  12: ['m-daydream', 'm-peaceful-forest'], // 铸币场
  13: ['c-the-charm', 'c-new-town'], // 面具剧场
  14: ['m-lanterns', 'm-fantasy-lament'], // 档案深处
  15: ['c-november-snow', 'm-sunset-plains'], // 天平庭
  16: ['m-contemplation', 'j-sneaking-around'], // 沉默之心
};

/** Normal fights in a daily region (1.0.96, 普通战斗也换曲): the lively tunes that were the map music up to 1.0.92 —
 *  the energy belongs in a fight. Same composer per region as before (1–8 Junkala, 9–12 RandomMind, 13–16 cynicmusic). */
export const REGION_BATTLE: Record<number, [string, string]> = {
  // 1.0.99: only the high-energy ones (measured onset strength and percussion); j-place-i-call-home is from the Calm
  // pack and made fights in region 1 sound calm (Lucas 12-10).
  1: ['j-grasslands', 'j-bazaar'],
  2: ['j-bazaar', 'j-tropical-island'],
  3: ['j-military-base', 'j-mines'],
  4: ['j-time-stands-still', 'j-sunshine-coast'],
  5: ['j-sunshine-coast', 'j-prairie-nights'],
  6: ['j-tropical-island', 'j-grasslands'],
  7: ['j-prairie-nights', 'j-mines'],
  8: ['j-mines', 'j-military-base'],
  9: ['r-exploration', 'r-bards-tale'],
  10: ['r-old-tower-inn', 'r-minstrel-dance'],
  11: ['r-kings-feast', 'r-rejoicing'],
  12: ['r-market-day', 'r-harvest-season'],
  13: ['c-town-theme', 'c-another-august'],
  14: ['c-another-august', 'c-crystal-cave'],
  15: ['c-battle-a', 'c-crystal-cave'],
  16: ['c-battle-b', 'c-another-august'],
};

export const TRACKS = {
  title: ['j-theme'],
  camp: ['r-rising-moon', 'm-a-small-fire-will-do'],
  /** 蚀变 maps of regions 1–16 (and the rift / grammar dungeons). */
  eroded: ['j-catacombs', 'j-whispers', 'j-witchs-lair'],
  /** C1 regions 17–20 (no bright map of their own). */
  c1: ['j-ancient-evil', 'j-wastelands'],
  zero: ['j-wastelands'],
  /** Battle pools: 40 tracks in all (Lucas 12-09: 先说至少 15 首, 又定「直接补到 40 首」, 1.0.74). battleTracks() gives the
   *  region's own composer a light extra weight (×2) so the whole pool still turns over. */
  elite: [
    'j-army', 'j-preparing', 'r-battle', 'c-battle-a', 'c-battle-b', 'x-swords', 'x-wolfgang-battle', 'x-cleyton-battle',
    'x-komiku-battle', 'x-hydrogene-rock', 'x-cleyton-fighting', 'x-epic-combat', 'x-fight-or-flee', 'x-heroic-stance',
    'x-cavern-blade', 'x-confrontation', 'x-too-strong', 'x-better-future', 'x-savior',
  ],
  boss: [
    'j-epic-boss', 'j-witches', 'c-dramatic-boss', 'c-sinister-boss', 'c-endgame', 'x-pursuit',
    'x-komiku-tough', 'x-great-boss', 'x-final-battle', 'x-war-theme', 'x-evil-boss', 'x-fire-dragon', 'x-qazi',
    'x-inferior-deity', 'x-big-bad', 'x-boss-metal', 'x-unchained', 'x-hunter',
  ],
  /** Story fights (Lina, Weber, …). */
  storyBoss: ['j-witches', 'x-pursuit', 'c-endgame', 'x-final-battle', 'x-heroic-stance', 'x-komiku-tough', 'x-qazi'],
  /** Bosses on 蚀变 maps. */
  erodedBoss: ['j-apocalypse', 'c-sinister-boss', 'c-dramatic-boss', 'x-evil-approach', 'x-pandemia', 'x-evil-boss', 'x-inferior-deity'],
  /** Story dialogue (Lucas 12-09 选 2): a long talk with a named character swaps the map tune for one of these. */
  story: ['c-lullaby', 'c-mysterious', 'c-the-charm'],
} as const;

export type BattleKind = 'normal' | 'elite' | 'boss' | 'storyBoss' | 'erodedBoss';

/** A region also borrows its neighbours' map tracks inside its block (不听腻, Lucas 12-09). */
const BLOCKS: Array<[number, number]> = [[1, 8], [9, 12], [13, 16]];

/** Normal fights (1.0.96): the region's two lively tunes twice, plus the next region's. 蚀变 / C1 maps keep their
 *  own music in normal fights (already tense). Returns null when the map music should simply go on. */
export function normalBattleTracks(bright: boolean, region: number): readonly string[] | null {
  const own = REGION_BATTLE[region];
  if (!bright || !own) return null;
  const next = REGION_BATTLE[region + 1] ?? REGION_BATTLE[region - 1];
  return [...own, ...own, ...next.filter((t) => !own.includes(t))];
}

/** Which tracks a map may play, own ones listed three times so they come up most (a weighted pool of 4–6 tracks:
 *  the region's two, plus the two neighbours' on each side within the same composer's block). `bright` false on
 *  regions 1–16 = a 蚀变 map. */
export function mapTracks(bright: boolean, region: number): readonly string[] {
  if (!bright || !REGION_TRACKS[region]) return region >= 17 ? TRACKS.c1 : TRACKS.eroded;
  const [lo, hi] = BLOCKS.find(([a, b]) => region >= a && region <= b)!;
  const own = REGION_TRACKS[region];
  const near: string[] = [];
  for (let d = 1; d <= 2; d++) for (const r of [region - d, region + d]) if (r >= lo && r <= hi) near.push(...REGION_TRACKS[r]);
  return [...own, ...own, ...own, ...near.slice(0, 4)];
}

/** A battle pool with the region's own composer's tracks listed twice (regions 1–8 j-, 9–12 r-, 13–16 c-). With 40
 *  battle tracks a ×3 weight would make two tracks half of what you hear (Lucas 12-09「15 首够吗」). */
export function battleTracks(kind: Exclude<BattleKind, 'normal'>, region: number): readonly string[] {
  const list: readonly string[] = TRACKS[kind];
  const mine = region <= 8 ? 'j' : region <= 12 ? 'r' : region <= 16 ? 'c' : 'j';
  const own = list.filter((t) => t[0] === mine);
  return [...list, ...own];
}

/** Every file name, for the build check in test/music.test.ts. */
export function allTracks(): string[] {
  return [...new Set([...Object.values(REGION_TRACKS).flat(), ...Object.values(REGION_BATTLE).flat(), ...Object.values(TRACKS).flat()])];
}

export const SFX_FILES = ['quest-step', 'quest-done', 'letter', 'solved', 'first-kill', 'correct', 'wrong', 'hit1', 'hit2', 'hit3', 'crit', 'hurt1', 'hurt2', 'parry', 'loot', 'ui', 'glass', 'step0', 'step2', 'step4', 'step6'] as const;
export type SfxFile = (typeof SFX_FILES)[number];
