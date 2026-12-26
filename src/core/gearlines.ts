// 武器的词条 (1.0.125, Lucas 2026-12-25; 游戏设计 九「防具减伤，武器出词条」): what a weapon can carry, how it is rolled and how it
// is said. What the lines do in a fight is in gearfx.ts.
//
// Armour (外套, 眼镜) only takes damage off (loot.ts). Weapons (笔, 护符, 词典, 耳机) carry lines: a green one has one
// percentage, from purple on there is one 大词条, which gives you something new to do, and two to four 小词条, each
// 「做到什么」 × 「得到什么」. What they all keep to: a line never lets you skip a question, needs no crowd of monsters, makes no
// more gear fall and never punishes a day off. The bold ones cost HP when they go wrong, and that is what armour is for.

import { between, makeRng, shuffle, type Rng } from './rng';
import type { Fx, FxId, GearLine, Item, LineGet, LineOn, Quality, Slot } from './types';

const ARMOR: Slot[] = ['coat', 'glasses'];
export const isWeapon = (slot: Slot): boolean => !ARMOR.includes(slot);

const pct = (v: number) => `${Math.round(v * 100)}%`;

// ---- 大词条 ----------------------------------------------------------------------------------------------------------

/** 叠写: `n` layers cashed in pay 1 + 2 + … + n steps, so waiting is worth it. Each layer you hold makes the next miss hurt
 *  this much more. */
export const STACK = { max: 12, hurt: 0.25 };
const stackShare = (n: number, step: number) => (n * (n + 1) * step) / 2;
/** 招惹: elites hit this much harder, and leave this many boons to pick from. Elites come from 9 级. */
export const TAUNT = { hurt: 1.5, cards: 4, from: 9 };
/** 追写 with a slip pays this share of a right one. */
export const MORE_NEAR = 0.5;
/** 字条: how often a monster you beat leaves one. */
export const NOTE_CHANCE: [number, number] = [0.25, 0.4];

interface FxDef {
  zh: string;
  /** Harvest (经验 and 金币, the word 连斩 uses) at level I and II: 1 = +100 %. 叠写: one step (stackShare). */
  pay: [number, number];
  /** Not on gear below this item level. */
  from?: number;
  text: (pay: number, lv: 1 | 2) => string;
  /** Said once, when the first weapon with it is put on: what to do, and its key. */
  teach: string[];
}

export const FX: Record<FxId, FxDef> = {
  more: {
    zh: '追写',
    pay: [0.8, 1],
    text: (p) => `怪倒下后按 N，再写它的一整句：写对收获 +${pct(p)}，有小错 +${pct(p * MORE_NEAR)}，写错不扣什么`,
    teach: ['怪倒下以后，它还有没露过的句子时，下面会亮出「N 追写」。按 N，看着中文写出整句德语。', '写对，这一场的经验和金币多一大截；写错不扣什么。不想写就按 Enter，和以前一样往下走。'],
  },
  stack: {
    zh: '叠写',
    pay: [0.04, 0.055],
    text: (p) =>
      `写对铭刻（Q）的题叠 1 层，最多 ${STACK.max} 层，换怪也留着。按 X 收成经验和金币：6 层得一只怪的 ${pct(stackShare(6, p))}，${STACK.max} 层 ${pct(stackShare(STACK.max, p))}。写错不清空，但每层让答错更疼 ${pct(STACK.hurt)}，倒下就全没了`,
    teach: ['选铭刻（Q）写对一题，叠 1 层，换一只怪也还在。越往上每一层越值钱。', '什么时候收由你定：按 X，叠的层变成经验和金币。攒着不收的时候，每一层都让你答错更疼，倒下就全没了。外套和眼镜好，就敢多攒几层。'],
  },
  taunt: {
    zh: '招惹',
    pay: [0, 0.5],
    from: TAUNT.from,
    text: (p) => `精英打人疼 ${pct(TAUNT.hurt - 1)}，打完从 ${TAUNT.cards} 张强化里挑${p ? `，精英的收获 +${pct(p)}` : ''}`,
    teach: [`戴着它，精英会更凶：打人疼 ${pct(TAUNT.hurt - 1)}。`, `打完精英，强化从 ${TAUNT.cards} 张里挑，不是 3 张。`],
  },
  call: {
    zh: '隔空点名',
    pay: [0.1, 0.15],
    text: (p) => `在地图上按 0，打出附近一只怪的德语名（名词带冠词）：它自己过来，第一题算你写对，收获 +${pct(p)}`,
    teach: ['在地图上按 0，会列出附近的怪，只有中文。打出其中一只的德语名，名词要带冠词。', '叫对了，它自己过来，第一题就算你写对了。叫错了没人应，要先打一场别的才能再叫。'],
  },
  kin: {
    zh: '词族',
    pay: [0.35, 0.5],
    text: (p) => `写对一个词再打倒它，会引来它的同根词（fahren 引来 die Fahrt）。打倒引来的那只，收获 +${pct(p)}`,
    teach: ['写对一个词，再打倒它，附近会冒出一只和它同根的词，头上有个标记。', '接着打它，收获更多。看看两个词长得哪里像，一起记更牢。'],
  },
  retry: {
    zh: '改一次',
    pay: [0.25, 0.4],
    text: (p, lv) => `${lv === 2 ? '每道题' : '每场第一次'}写错，先圈出错在哪里，不给答案，让你改一次：改对不挨打，收获 +${pct(p)}（这个词还是记成写错过）`,
    teach: ['写错的时候，它先圈出错的地方，不告诉你答案，你可以改一次。', '改对了，这一下不挨打，收获还多一些。词还是记成写错过，以后会再来找你。'],
  },
  ear: {
    zh: '只听',
    pay: [0.3, 0.5],
    text: (p) => `以前写对过的词，第一题常常只有声音：它说一句话，把那个词含糊带过。听出来写对，收获 +${pct(p)}`,
    teach: ['碰到以前写对过的词，第一题常常只放声音：它说一句话，那个词含糊带过，纸上没有德语也没有中文。', '听出该用哪种形式，把那个词写下来。写对，这一场收获更多；写错照常挨打。想再听就点喇叭，或者先按 Esc 再按 V。'],
  },
  shadow: {
    zh: '影读',
    pay: [0.5, 0.65],
    text: (p) => `怪倒下后按 S，它的句子只放声音不给字，跟着读出来：读对，收获 +${pct(p)}`,
    teach: ['怪倒下以后，下面会亮出「S 影读」。按 S，它放一句话，不给你看字；听完按住 S，跟着读出来。', '读得像，收获更多；读不像可以再读，不扣什么。开了安静模式或没有麦克风时，改成听写：放一句这场没出现过的，听完写下来。'],
  },
  note: {
    zh: '字条',
    pay: [1, 1.25],
    text: (p, lv) => `打倒一只怪，${lv === 2 ? '常常' : '有时'}会掉一张字条：一句挖了空的德语，答案是附近另一只怪。下一场就找它，收获 +${pct(p)}`,
    teach: ['怪倒下时有时会掉一张字条，上面是一句德语，挖掉了一个词，没有中文。', '那个词就在附近的怪里。读懂句子，下一场就打它，收获多很多；先打了别的，字条就作废。'],
  },
};
export const FX_IDS = Object.keys(FX) as FxId[];

/** What it pays at this level. */
export const fxPay = (id: FxId, lv: 1 | 2): number => FX[id].pay[lv - 1];
/** 叠写: the share of one monster's harvest that `n` layers are worth. */
export const stackPay = (n: number, lv: 1 | 2): number => stackShare(n, fxPay('stack', lv));

/** 「追写」, 「追写 II」. */
export const fxName = (f: Fx): string => (f.lv === 2 ? `${FX[f.id].zh} II` : FX[f.id].zh);
export const fxText = (f: Fx): string => FX[f.id].text(fxPay(f.id, f.lv), f.lv);

// ---- 小词条 ----------------------------------------------------------------------------------------------------------

type ByQuality = [purple: number, orange: number, red: number];

interface LineDef {
  /** 「写对一个动词」, 「每写对 3 个动词」. */
  zh: (n: number) => string;
  /** 言灵 each time. */
  res?: ByQuality;
  /** 碎片 each time: 1/2 is one every second time. */
  shard?: ByQuality;
  /** The purple share of this fight's gold and XP, and of your HP. */
  gold?: number;
  xp?: number;
  heal?: number;
}

const RARE: Pick<LineDef, 'res' | 'shard'> = { res: [2, 2, 3], shard: [1, 1, 2] };
const once = (zh: string) => () => zh;

/** What happens seldom pays more. A pair the boons of a trip already have (「!」 and XP …) is left out, and what makes no sense
 *  at a bonfire (言灵, HP). */
export const LINES: Record<LineOn, LineDef> = {
  umlaut: { zh: once('写对带 ä ö ü ß 的词'), ...RARE, gold: 0.4, xp: 0.15, heal: 0.08 },
  long: { zh: once('写对 10 个字母以上的词'), ...RARE, gold: 0.3, xp: 0.12, heal: 0.06 },
  split: { zh: once('写对能拆开的词（Haustür、anrufen）'), ...RARE, gold: 0.4, xp: 0.15, heal: 0.08 },
  verb: { zh: (n) => (n > 1 ? `每写对 ${n} 个动词` : '写对一个动词'), res: [1, 1, 2], shard: [1 / 2, 1 / 2, 1], gold: 0.2, heal: 0.05 },
  due: { zh: once('打倒带「!」的怪'), ...RARE, gold: 0.3, heal: 0.08 },
  fresh: { zh: once('新词第一次就写对'), ...RARE, gold: 0.3, xp: 0.1, heal: 0.06 },
  carve: { zh: (n) => (n > 1 ? `每写对 ${n} 道铭刻（Q）的题` : '写对一道铭刻（Q）的题'), res: [1, 1, 2], shard: [1 / 3, 1 / 3, 1 / 2], gold: 0.1, heal: 0.03 },
  whole: { zh: once('写对一整句（终结技、追写）'), ...RARE, gold: 0.35, heal: 0.08 },
  shadow: { zh: (n) => (n > 1 ? `每读对 ${n} 次跟读` : '跟读读对'), res: [1, 1, 2], shard: [1 / 2, 1 / 2, 1], gold: 0.2, xp: 0.1, heal: 0.06 },
  camp: { zh: (n) => (n > 1 ? `篝火抽查每答对 ${n} 题` : '篝火抽查答对一题'), shard: [1 / 3, 1 / 3, 1 / 2], gold: 0.4, xp: 0.4 },
};
const GETS: LineGet[] = ['res', 'shard', 'gold', 'xp', 'heal'];
/** Every line there is. */
export const LINE_KINDS: Array<Pick<GearLine, 'on' | 'get'>> = (Object.keys(LINES) as LineOn[]).flatMap((on) => GETS.filter((get) => LINES[on][get] !== undefined).map((get) => ({ on, get })));

/** Shares on orange and red gear, against purple; each roll lands within ± LINE_SPREAD of that. */
const LINE_MULT: Partial<Record<Quality, number>> = { purple: 1, orange: 1.2, red: 1.4 };
const LINE_SPREAD = 0.15;

function lineValue(rng: Rng, q: Quality, on: LineOn, get: LineGet): number {
  const v = LINES[on][get]!;
  if (Array.isArray(v)) return v[q === 'red' ? 2 : q === 'orange' ? 1 : 0];
  return Math.round(v * (LINE_MULT[q] ?? 1) * between(rng, 1 - LINE_SPREAD, 1 + LINE_SPREAD) * 100) / 100;
}

export function lineText(l: GearLine): string {
  const zh = LINES[l.on].zh;
  switch (l.get) {
    case 'res':
      return `${zh(1)}：言灵 +${l.v}`;
    case 'shard':
      return l.v < 1 ? `${zh(Math.round(1 / l.v))}：碎片 +1` : `${zh(1)}：碎片 +${l.v}`;
    case 'gold':
      return l.on === 'camp' ? `${zh(1)}：得一只怪的 ${pct(l.v)} 金币` : `${zh(1)}：这一场金币 +${pct(l.v)}`;
    case 'xp':
      return `${zh(1)}：${l.on === 'camp' ? '这一题' : '这一场'}经验 +${pct(l.v)}`;
    case 'heal':
      return `${zh(1)}：回 ${pct(l.v)} 生命`;
  }
}

// ---- 出词条 ----------------------------------------------------------------------------------------------------------

const LINE_COUNT: Record<Quality, number> = { white: 0, green: 0, purple: 2, orange: 3, red: 4 };
const same = (a: Pick<GearLine, 'on' | 'get'>, b: Pick<GearLine, 'on' | 'get'>) => a.on === b.on && a.get === b.get;

/** The level of the 大词条 a piece of this quality has; 0: none. */
export const fxLevel = (q: Quality): 0 | 1 | 2 => (q === 'purple' ? 1 : q === 'orange' || q === 'red' ? 2 : 0);

/** `n` different 小词条 for a weapon of this quality, none of the kinds in `not`. */
export function rollLines(rng: Rng, q: Quality, n: number = LINE_COUNT[q], not: GearLine[] = []): GearLine[] {
  return shuffle(rng, LINE_KINDS.filter((k) => !not.some((x) => same(x, k))))
    .slice(0, n)
    .map(({ on, get }) => ({ on, get, v: lineValue(rng, q, on, get) }));
}

/** 鉴定 answered right: the line is rolled again and the better number stays. */
export function betterLine(l: GearLine, q: Quality, rng: Rng): void {
  l.v = Math.max(l.v, lineValue(rng, q, l.on, l.get));
}

/** `n` different 大词条 for a weapon of this quality and item level, without the ones in `not`. */
export function rollFx(rng: Rng, q: Quality, ilvl: number, n = 1, not: FxId[] = []): Fx[] {
  const lv = fxLevel(q);
  if (!lv) return [];
  return shuffle(rng, FX_IDS.filter((id) => !not.includes(id) && ilvl >= (FX[id].from ?? 0)))
    .slice(0, n)
    .map((id) => ({ id, lv }));
}

/** A purple or better weapon from before 1.0.125 gets a 大词条 for nothing; its percentages and its 传说效果 stay. Rolled from its
 *  own id, so it is the same one on every device. True: it got one. */
export function giveFx(it: Item | null | undefined): boolean {
  if (!it || it.fx || !isWeapon(it.slot) || !fxLevel(it.quality)) return false;
  let seed = 7;
  for (const c of it.id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  it.fx = rollFx(makeRng(seed), it.quality, it.ilvl)[0];
  return true;
}
