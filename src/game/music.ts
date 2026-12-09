// 背景音乐曲目表 (游戏设计 十三「音频」, Lucas 2026-12-09 选方案 1「混合」, 1.0.70).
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
  camp: ['r-rising-moon'],
  /** 蚀变 maps of regions 1–16 (and the rift / grammar dungeons). */
  eroded: ['j-catacombs', 'j-whispers', 'j-witchs-lair'],
  /** C1 regions 17–20 (no bright map of their own). */
  c1: ['j-ancient-evil', 'j-wastelands'],
  zero: ['j-wastelands'],
  elite: ['j-army', 'j-preparing'],
  boss: ['j-epic-boss'],
  /** Story fights (Lina, Weber, …): the witches' encounter. */
  storyBoss: ['j-witches'],
  /** Bosses on 蚀变 maps. */
  erodedBoss: ['j-apocalypse'],
} as const;

export type BattleKind = 'normal' | 'elite' | 'boss' | 'storyBoss' | 'erodedBoss';

/** Which list plays on a map. `bright` false on regions 1–16 = a 蚀变 map. */
export function mapTracks(bright: boolean, region: number): readonly string[] {
  if (bright && REGION_TRACKS[region]) return REGION_TRACKS[region];
  return region >= 17 ? TRACKS.c1 : TRACKS.eroded;
}

/** Every file name, for the build check in test/music.test.ts. */
export function allTracks(): string[] {
  return [...new Set([...Object.values(REGION_TRACKS).flat(), ...Object.values(TRACKS).flat()])];
}

export const SFX_FILES = ['correct', 'wrong', 'hit1', 'hit2', 'hit3', 'crit', 'hurt1', 'hurt2', 'parry', 'loot', 'ui', 'glass', 'step0', 'step2', 'step4', 'step6'] as const;
export type SfxFile = (typeof SFX_FILES)[number];
