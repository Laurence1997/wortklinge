// 背景音乐曲目表 (游戏设计 十三「音频」, Lucas 2026-12-09 选方案 1「混合」, 1.0.72).
// All tracks are CC0 files in public/music/ (64 kbps ogg, loudness −18 LUFS); credits in public/music/CREDITS.txt.
// Rule: both tracks of a daily region come from the same composer — regions 1–8 Juhani Junkala (JRPG packs),
// 9–12 RandomMind (medieval), 13–16 cynicmusic. Everything that is not a daily region is Junkala.

/** Daily (bright) regions: two tracks each, played in turn with a rest in between. */
export const REGION_TRACKS: Record<number, [string, string]> = {
  1: ['j-grasslands', 'j-place-i-call-home'], // 余烬营地
  2: ['j-bazaar', 'j-home-town'], // 面包集市
  3: ['j-military-base', 'j-mines'], // 铁轨镇
  4: ['j-time-stands-still', 'j-peaceful-days'], // 租屋城
  5: ['j-sand-castles', 'j-summer-memories'], // 泉疗镇
  6: ['j-tropical-island', 'j-sunshine-coast'], // 雾港
  7: ['j-prairie-nights', 'j-childhood-friends'], // 印章城
  8: ['j-sneaking-around', 'j-innocence'], // 工坊城
  9: ['r-exploration', 'r-bards-tale'], // 电波塔
  10: ['r-old-tower-inn', 'r-minstrel-dance'], // 心巷
  11: ['r-kings-feast', 'r-rejoicing'], // 议会堡
  12: ['r-market-day', 'r-harvest-season'], // 铸币场
  13: ['c-town-theme', 'c-new-town'], // 面具剧场
  14: ['c-another-august', 'c-crystal-cave'], // 档案深处
  15: ['c-aquaria', 'c-icy-realm'], // 天平庭
  16: ['c-november-snow', 'c-calm-piano'], // 沉默之心
};

export const TRACKS = {
  title: ['j-theme'],
  camp: ['r-rising-moon', 'r-old-tower-inn'],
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

/** Daily regions by composer: a region also borrows its neighbours' tracks inside its own block (不听腻, Lucas 12-09). */
const BLOCKS: Array<[number, number]> = [[1, 8], [9, 12], [13, 16]];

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
  return [...new Set([...Object.values(REGION_TRACKS).flat(), ...Object.values(TRACKS).flat()])];
}

export const SFX_FILES = ['quest-step', 'quest-done', 'letter', 'solved', 'first-kill', 'correct', 'wrong', 'hit1', 'hit2', 'hit3', 'crit', 'hurt1', 'hurt2', 'parry', 'loot', 'ui', 'glass', 'step0', 'step2', 'step4', 'step6'] as const;
export type SfxFile = (typeof SFX_FILES)[number];
