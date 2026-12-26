import { CONFIG } from './config';
import { fxLevel, isWeapon, rollFx, rollLines } from './gearlines';
import { between, pick, weighted, type Rng } from './rng';
import type { Affix, AffixKey, Item, Legendary, Quality, Slot } from './types';

const NAMES: Record<Slot, Record<Quality, string[]>> = {
  pen: {
    white: ['秃头铅笔', '断尖圆珠笔', '营地粉笔'],
    green: ['磨尖的铅笔', '旧钢笔', '记号笔'],
    purple: ['守夜人的鹅毛笔', '灰烬钢笔'],
    orange: ['冠词审判者'],
    red: ['失语者的最后一支笔'],
  },
  coat: {
    white: ['破外套', '旧雨衣', '烧焦的外套'],
    green: ['厚呢大衣', '补过的雨衣', '工装夹克'],
    purple: ['守火人斗篷', '铁轨工大衣'],
    orange: ['冠词审判者的长袍'],
    red: ['沉默织成的外衣'],
  },
  amulet: {
    white: ['旧车票', '钥匙扣', '纽扣'],
    green: ['褪色的车票护符', '铜钥匙坠'],
    purple: ['余烬吊坠', '无名者的戒指'],
    orange: ['冠词审判者的徽记'],
    red: ['被叫回的名字'],
  },
  dict: {
    white: ['缺页小词典', '单词卡片'],
    green: ['口袋词典', '旧语法书'],
    purple: ['守夜人笔记', '烧焦的杜登'],
    orange: ['冠词审判者的典籍'],
    red: ['完整的杜登'],
  },
  // 0.6 第 6 块 (23 级): the fifth slot; main stat = less damage after a wrong answer.
  glasses: {
    white: ['裂了一片的眼镜', '站台捡的墨镜'],
    green: ['站长的老花镜', '圆框眼镜'],
    purple: ['检票员的单片镜', '时刻表读书镜'],
    orange: ['冠词审判者的镜片'],
    red: ['看穿沉默的镜片'],
  },
  // 34 级 第 6 个部位: listening questions hit harder.
  phones: {
    white: ['缠着胶布的耳机', '车站捡的耳塞'],
    green: ['广播员的旧耳机', '降噪耳罩'],
    purple: ['调度室的监听耳机', '听得见低语的耳机'],
    orange: ['冠词审判者的耳罩'],
    red: ['听见沉默的耳机'],
  },
};

/** 防具 (1.0.125, Lucas 2026-12-25「防具做成减少伤害」; 游戏设计 九「防具减伤，武器出词条」): coat and glasses only take damage off,
 *  they carry no lines and are not reforged. The coat works on every hit, the glasses after a wrong answer. By quality,
 *  whatever an old save stored: a coat was HP +5 / 10 / 15 / 20 % before, glasses −5 / 8 / 12 / 16 / 20 %. */
export const COAT_MAIN: Record<Quality, number> = { white: 0.04, green: 0.08, purple: 0.16, orange: 0.24, red: 0.32 };
export const GLASSES_MAIN: Record<Quality, number> = { white: 0.05, green: 0.08, purple: 0.14, orange: 0.2, red: 0.26 };
/** Glasses drop only from Lv23 (region 3). */
export const GLASSES_FROM = 23;
/** 传说效果 (系统审查 2026-11-26, 暂定 values): different kinds stack, two of the same kind count once. Only gear from before
 *  1.0.125 has one: orange and red weapons get a 大词条 at level II instead. */
export const LEGENDARY: Record<Legendary, { zh: string; fx: string }> = {
  articleJudgement: { zh: '冠词审判', fx: '答对冠词题或选对冠词后，下一击伤害翻倍' },
  inkCrit: { zh: '墨痕', fx: '打字题暴击率 +10%' },
  comboHeal: { zh: '余烬', fx: '连击每到 5 的倍数，回复 5% 生命' },
  listenEcho: { zh: '回声', fx: '听力题答对后，下一击伤害 ×1.5' },
};

/** 词典 main stat by quality (系统审查 2026-11-26, replaces 低语纸条上限): typed questions hit this much harder. */
export const DICT_MAIN: Record<Quality, number> = { white: 0.05, green: 0.08, purple: 0.12, orange: 0.16, red: 0.2 };
/** A dictionary's damage bonus; old saves stored a note count (1–4) there, read by quality instead. */
export function dictMain(it: Pick<Item, 'main' | 'quality'> | undefined): number {
  if (!it) return 0;
  return it.main >= 1 ? DICT_MAIN[it.quality] : it.main;
}
/** 耳机 (34 级, 第 6 个部位): main stat = listening questions hit this much harder (暂定, by quality); +4% per tier. */
export const PHONES_FROM = 34;
export const PHONES_MAIN: Record<Quality, number> = { white: 0.05, green: 0.08, purple: 0.12, orange: 0.16, red: 0.2 };
export const PHONES_PER_TIER = 0.04;
/** 装备数值重整 (Lucas 2026-12-09「按推荐」, 数值体检和设计模板): the pen / coat / amulet main stat is a fixed share by
 *  quality and no longer grows with item level (it used to, on top of the monster's own level scaling, so from about
 *  80 everything died in one hit). Pen = damage +%, amulet = crit chance; the coat takes damage off (COAT_MAIN). */
export const PEN_MAIN: Record<Quality, number> = { white: 0, green: 0.05, purple: 0.1, orange: 0.15, red: 0.2 };
export const AMULET_MAIN: Record<Quality, number> = { white: 0, green: 0.02, purple: 0.04, orange: 0.06, red: 0.08 };
const BY_QUALITY: Partial<Record<Slot, Record<Quality, number>>> = { pen: PEN_MAIN, coat: COAT_MAIN, amulet: AMULET_MAIN, glasses: GLASSES_MAIN };
/** The pen / coat / amulet / glasses main stat of an item (by quality, whatever an old save stored). 0 for the others / none. */
export function gearMain(it: Pick<Item, 'slot' | 'quality'> | undefined): number {
  return (it && BY_QUALITY[it.slot]?.[it.quality]) ?? 0;
}
/** The slots that drop at this item level. */
export function slotsAt(ilvl: number): Slot[] {
  return ['pen', 'coat', 'amulet', 'dict', ...(ilvl >= GLASSES_FROM ? (['glasses'] as Slot[]) : []), ...(ilvl >= PHONES_FROM ? (['phones'] as Slot[]) : [])];
}
/** One piece in five is armour, the rest are weapons: there is more to try out in a weapon (1.0.125). */
export const ARMOR_SHARE = 0.2;
function rollSlot(rng: Rng, ilvl: number): Slot {
  const armor = rng() < ARMOR_SHARE;
  return pick(rng, slotsAt(ilvl).filter((x) => isWeapon(x) !== armor));
}

export const SLOT_ZH: Record<Slot, string> = { pen: '笔', coat: '外套', amulet: '护符', dict: '词典', glasses: '眼镜', phones: '耳机' };
export const QUALITY_ZH: Record<Quality, string> = { white: '普通', green: '优秀', purple: '史诗', orange: '传说', red: '套装最高档' };

export const AFFIX_ZH: Record<AffixKey, (v: number) => string> = {
  dmg: (v) => `伤害 +${pct(v)}`,
  hp: (v) => `生命 +${pct(v)}`,
  pen: (v) => `护甲穿透 +${pct(v)}`,
  vsMasc: (v) => `选对冠词时，对阳性怪伤害 +${pct(v)}`,
  vsFem: (v) => `选对冠词时，对阴性怪伤害 +${pct(v)}`,
  vsNeut: (v) => `选对冠词时，对中性怪伤害 +${pct(v)}`,
  wrongDmgReduce: (v) => `答错时受到伤害 −${pct(v)}`,
  xp: (v) => `经验 +${pct(v)}`,
  dropRate: (v) => `掉宝率 +${pct(v)}`,
};

function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

/** Affix ranges by quality (游戏设计 › 词条库, scaled down for Lv 1–10). */
export const AFFIX_RANGE: Record<AffixKey, Record<'green' | 'purple' | 'orange', [number, number]>> = {
  dmg: { green: [0.06, 0.1], purple: [0.11, 0.16], orange: [0.17, 0.22] },
  hp: { green: [0.05, 0.08], purple: [0.09, 0.13], orange: [0.14, 0.2] },
  pen: { green: [0.02, 0.03], purple: [0.04, 0.05], orange: [0.06, 0.07] },
  vsMasc: { green: [0.05, 0.08], purple: [0.09, 0.13], orange: [0.14, 0.2] },
  vsFem: { green: [0.05, 0.08], purple: [0.09, 0.13], orange: [0.14, 0.2] },
  vsNeut: { green: [0.05, 0.08], purple: [0.09, 0.13], orange: [0.14, 0.2] },
  wrongDmgReduce: { green: [0.03, 0.05], purple: [0.06, 0.08], orange: [0.09, 0.12] },
  xp: { green: [0.02, 0.03], purple: [0.04, 0.05], orange: [0.06, 0.08] },
  dropRate: { green: [0.05, 0.1], purple: [0.11, 0.2], orange: [0.21, 0.3] },
};

/** Old saves (before 2026-11-24): the removed affixes become 伤害 +% of the same standing in its range. */
const LEGACY_RANGE: Record<string, Record<'green' | 'purple' | 'orange', [number, number]>> = {
  typedDmg: AFFIX_RANGE.dmg,
  sentenceDmg: AFFIX_RANGE.dmg,
  choiceCrit: { green: [0.02, 0.03], purple: [0.04, 0.05], orange: [0.06, 0.07] },
};
export function convertLegacyAffixes(it: Item | null | undefined): void {
  if (!it?.affixes) return;
  const q = (it.quality === 'white' ? 'green' : it.quality) as 'green' | 'purple' | 'orange';
  for (const a of it.affixes as Array<{ key: string; value: number }>) {
    const old = LEGACY_RANGE[a.key];
    if (!old) continue;
    const [lo, hi] = old[q];
    const [nlo, nhi] = AFFIX_RANGE.dmg[q];
    const f = hi > lo ? Math.min(1, Math.max(0, (a.value - lo) / (hi - lo))) : 0.5;
    a.key = 'dmg';
    a.value = Math.round((nlo + f * (nhi - nlo)) * 100) / 100;
  }
}

/** The percentages a weapon can have (1.0.125): HP and 答错受伤 belong to armour, on old weapons they stay. */
export const WEAPON_AFFIX: AffixKey[] = (Object.keys(AFFIX_RANGE) as AffixKey[]).filter((k) => k !== 'hp' && k !== 'wrongDmgReduce');
/** 红装 (111 级): orange ranges, raised by this much (暂定). */
export const RED_AFFIX = 1.15;
export function affixRange(k: AffixKey, q: Quality): [number, number] {
  if (q === 'red') {
    const [lo, hi] = AFFIX_RANGE[k].orange;
    return [lo * RED_AFFIX, hi * RED_AFFIX];
  }
  return AFFIX_RANGE[k][(q === 'white' ? 'green' : q) as 'green' | 'purple' | 'orange'];
}

export function rollQuality(rng: Rng, maxQuality: Quality, guaranteeMin?: Quality): Quality {
  const order: Quality[] = ['white', 'green', 'purple', 'orange', 'red'];
  const w = { ...CONFIG.loot.qualityWeights } as Record<Quality, number>;
  let q = weighted(rng, w);
  if (order.indexOf(q) > order.indexOf(maxQuality)) q = maxQuality;
  if (guaranteeMin && order.indexOf(q) < order.indexOf(guaranteeMin)) q = guaranteeMin;
  return q;
}

let counter = 0;

export function makeItem(rng: Rng, ilvl: number, quality: Quality, slot?: Slot): Item {
  const s: Slot = slot ?? rollSlot(rng, ilvl);
  const main = s === 'dict' ? DICT_MAIN[quality] : s === 'phones' ? PHONES_MAIN[quality] : gearMain({ slot: s, quality });
  // A green weapon has one percentage, from purple on it has word lines (gearlines.ts); armour has nothing but its main stat.
  const affixes: Affix[] = [];
  if (isWeapon(s) && quality === 'green') {
    const key = pick(rng, WEAPON_AFFIX);
    const [lo, hi] = affixRange(key, quality);
    affixes.push({ key, value: Math.round(between(rng, lo, hi) * 100) / 100 });
  }
  counter += 1;
  return {
    id: `it${Date.now().toString(36)}${counter}${Math.floor(rng() * 1e4)}`,
    slot: s,
    quality,
    ilvl,
    name: pick(rng, NAMES[s][quality]),
    main,
    affixes,
    ...(isWeapon(s) && fxLevel(quality) ? { fx: rollFx(rng, quality, ilvl)[0], lines: rollLines(rng, quality) } : {}),
  };
}

export function mainStatText(it: Item): string {
  switch (it.slot) {
    case 'pen':
      return `伤害 +${Math.round(gearMain(it) * 100)}%`;
    case 'coat':
      return `受到的伤害 −${Math.round(gearMain(it) * 100)}%`;
    case 'amulet':
      return `暴击率 +${Math.round(gearMain(it) * 100)}%`;
    case 'dict':
      return `打字题伤害 +${Math.round(dictMain(it) * 100)}%`;
    case 'glasses':
      return `答错时受到的伤害 −${Math.round(gearMain(it) * 100)}%`;
    case 'phones':
      return `听力题伤害 +${Math.round(it.main * 100)}%（每档再 +${Math.round(PHONES_PER_TIER * 100)}%）`;
  }
}

/** Rough power score to compare items in the bag. */
export function itemScore(it: Item): number {
  const base = it.slot === 'amulet' ? gearMain(it) * 500 : (it.slot === 'dict' ? dictMain(it) : it.slot === 'phones' ? it.main : gearMain(it)) * 200;
  // 碎片换档: a pen / coat / amulet tier is worth far more than its main stat.
  const tier = ['pen', 'coat', 'amulet'].includes(it.slot) ? (it.tier ?? 0) * 40 : 0;
  return base + tier + it.affixes.reduce((s, a) => s + a.value * 60, 0) + (it.fx?.lv ?? 0) * 10 + (it.lines?.length ?? 0) * 7;
}

export function requiredLevel(it: Item): number {
  return Math.max(1, it.ilvl - 2);
}
