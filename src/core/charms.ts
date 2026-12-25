// 短句 / 俚语 (游戏设计 九「短句卡和俚语效果表」; Lucas 2026-11-25 瘦身: the 秘术栏 is gone). Two pool skills: 「短句」
// (owned with the first card, 3 级) and 「俚语」 (50 级) take a skill slot each; before the slots open at 10, 「短句」 is
// carried free. Each skill holds one pick (a card / a slang line) chosen in the wordbook. Each fight it can be shouted once: type the whole sentence and its effect lands on numbers only (damage, HP, hits
// taken, drops, XP, gold, the monster's pace), never on learning. Before 33 shouting takes the turn (the monsters act);
// from 33 it is a bonus action (附赠动作). Slang only works on the situation it names; the wrong one backfires: no
// effect, and this fight's next wrong answer is hit +50%.

import { normalize } from './grading';
import { SAYINGS } from '../data/sayings';
import { maxHp, type GameState } from './state';

export const CHARM = {
  from: 3,
  slangFrom: 50,
  bonusFrom: 33,
  twoSlotsFrom: 81,
  backfireMult: 1.5,
};

/** Effects a shout can set for the rest of the fight (on PlayerFx, shared by a pack). */
export interface CharmFx {
  /** Shouted this fight (ids). */
  used: string[];
  firstWrongHalf?: boolean;
  firstWrongDone?: boolean;
  xp?: number;
  quickMs?: number;
  crit?: number;
  shard?: number;
  firstQ?: number;
  vsReview?: number;
  firstThree?: number;
  lowHeal?: boolean;
  vsHigher?: number;
  drop?: number;
  keepCombo?: boolean;
  delay?: number;
  taken?: number;
  gold?: number;
  typed?: number;
  replay?: number;
  chargeHalf?: boolean;
  afterHeal?: number;
  dmg?: number;
  /** 俚语 Ich drück dir die Daumen: chance of gear in this elite's chest (1.0.118). */
  eliteGear?: number;
  /** Backfire: the next wrong answer is hit ×1.5. */
  backfire?: boolean;
}

export type CharmKind = 'card' | 'slang';

export interface CharmDef {
  id: string;
  kind: CharmKind;
  /** The whole sentence to type. */
  de: string;
  zh: string;
  /** What it does, in Chinese (shown in the 秘术 panel). */
  fx: string;
  /** Slang only: the situation in Chinese. */
  when?: string;
  apply: (f: CharmFx, s: GameState) => string | void;
}

// The 20 cards in the game differ from the doc's table in 7 places: each takes the closest row (doc rule).
const CARD_FX: Record<string, { fx: string; apply: CharmDef['apply'] }> = {
  sicher: { fx: '本场第一次答错只受一半伤害', apply: (f) => void (f.firstWrongHalf = true) },
  uebung: { fx: '本场经验 +10%', apply: (f) => void (f.xp = (f.xp ?? 0) + 0.1) },
  klar: { fx: '本场快答线放宽 1 秒', apply: (f) => void (f.quickMs = (f.quickMs ?? 0) + 1000) },
  problem: { fx: '立即回 15% 生命', apply: (_f, s) => heal(s, 0.15) },
  sehen: { fx: '本场暴击率 +5%', apply: (f) => void (f.crit = (f.crit ?? 0) + 0.05) },
  endeGut: { fx: '本场击杀时多 1 片碎片', apply: (f) => void (f.shard = (f.shard ?? 0) + 1) },
  anfang: { fx: '本场第一题伤害 ×1.5', apply: (f) => void (f.firstQ = 1.5) },
  spaet: { fx: '本场对复习怪伤害 +20%', apply: (f) => void (f.vsReview = 0.2) },
  glueck: { fx: '本场掉东西的机会 +20%，精英宝箱出装备也算', apply: (f) => void (f.drop = (f.drop ?? 0) + 0.2) },
  besserung: { fx: '战斗结束后回 50% 生命', apply: (f) => void (f.afterHeal = 0.5) },
  // closest rows (暂定): Schönes Wochenende → Los geht's!, Bis morgen → Ohne Fleiß kein Preis, Das ist mir egal → Na und?,
  // Ordnung muss sein → Schon gut., Morgen ist auch noch ein Tag → Moment mal!, Andere Länder, andere Sitten → Nur Mut!,
  // Wie bitte? → Noch einmal, bitte., Keine Ahnung, Kopf hoch, Zeit ist Geld as in the table.
  wochenende: { fx: '本场前 3 题伤害 +15%', apply: (f) => void (f.firstThree = 0.15) },
  morgen: { fx: '本场打字题伤害 +10%', apply: (f) => void (f.typed = 0.1) },
  ahnung: { fx: '本场一次答错不断连击', apply: (f) => void (f.keepCombo = true) },
  egal: { fx: '本场第一次被蓄力大招打中时伤害减半', apply: (f) => void (f.chargeHalf = true) },
  zeit: { fx: '本场金币 +25%', apply: (f) => void (f.gold = (f.gold ?? 0) + 0.25) },
  ordnung: { fx: '本场受到伤害 −10%', apply: (f) => void (f.taken = (f.taken ?? 0) + 0.1) },
  nochEinTag: { fx: '怪的下一次出手推迟一回合', apply: (f) => void (f.delay = (f.delay ?? 0) + 1) },
  sitten: { fx: '本场对等级高于自己的怪伤害 +15%', apply: (f) => void (f.vsHigher = 0.15) },
  kopf: { fx: '本场生命低于 30% 时自动回 25%（一次）', apply: (f) => void (f.lowHeal = true) },
  bitte: { fx: '本场听力题多一次免费重听', apply: (f) => void (f.replay = (f.replay ?? 0) + 1) },
};

function heal(s: GameState, pct: number): string {
  const max = maxHp(s);
  const before = s.hp;
  s.hp = Math.min(max, s.hp + Math.round(max * pct));
  return `回了 ${s.hp - before} 点生命`;
}

/** Situation a slang line names. `ctx` is filled by the caller from the fight. */
export interface CharmCtx {
  struct: boolean;
  cursed: boolean;
  pack: boolean;
  red: boolean;
  challenge: boolean;
  elite: boolean;
  /** Berlin hour 0–23. */
  hour: number;
}

export interface SlangDef extends CharmDef {
  fits: (c: CharmCtx) => boolean;
  /** Where it comes from (shown when not owned). */
  source: string;
}

export const SLANG: SlangDef[] = [
  { id: 'bahnhof', kind: 'slang', de: 'Ich verstehe nur Bahnhof.', zh: '我完全听不懂', when: '结构魔', fx: '它的下一次出手推迟 2 回合', source: '流浪商人的俚语卷轴', fits: (c) => c.struct, apply: (f) => void (f.delay = (f.delay ?? 0) + 2) },
  { id: 'wurst', kind: 'slang', de: 'Das ist mir Wurst.', zh: '我无所谓', when: '诅咒怪', fx: '直接破咒', source: 'Konrad 支线最后一环', fits: (c) => c.cursed, apply: () => 'curse' },
  { id: 'bock', kind: 'slang', de: 'Kein Bock!', zh: '没兴趣 / 不想干', when: '群怪战', fx: '本场伤害 +30%', source: '流浪商人的俚语卷轴', fits: (c) => c.pack, apply: (f) => void (f.dmg = (f.dmg ?? 0) + 0.3) },
  { id: 'mirEgal', kind: 'slang', de: 'Mir doch egal!', zh: '关我什么事', when: '红名怪', fx: '本场受到伤害 −25%', source: '流浪商人的俚语卷轴', fits: (c) => c.red, apply: (f) => void (f.taken = (f.taken ?? 0) + 0.25) },
  { id: 'bier', kind: 'slang', de: 'Das ist nicht mein Bier.', zh: '这不关我的事', when: '挑战怪', fx: '本场受到伤害 −20%', source: '流浪商人的俚语卷轴', fits: (c) => c.challenge, apply: (f) => void (f.taken = (f.taken ?? 0) + 0.2) },
  { id: 'daumen', kind: 'slang', de: 'Ich drück dir die Daumen.', zh: '祝你好运（我为你捏把汗）', when: '精英', fx: '这只精英的宝箱出装备的机会 ×1.5', source: 'Lina 支线最后一环', fits: (c) => c.elite, apply: (f) => void (f.eliteGear = 1.5) },
  { id: 'mahlzeit', kind: 'slang', de: 'Mahlzeit!', zh: '午饭时间到了（午间问候）', when: '德国时间 11–14 点', fx: '回 30% 生命', source: '流浪商人的俚语卷轴', fits: (c) => c.hour >= 11 && c.hour < 14, apply: (_f, s) => heal(s, 0.3) },
  { id: 'schwein', kind: 'slang', de: 'Schwein gehabt!', zh: '运气真好', when: '任何怪（不反噬）', fx: '下一只怪的金币和碎片翻倍', source: '流浪商人的俚语卷轴', fits: () => true, apply: (_f, s) => void (s.flags.schweinNext = true) },
];

export const CARDS: CharmDef[] = SAYINGS.filter((x) => CARD_FX[x.id]).map((x) => ({
  id: x.id,
  kind: 'card' as const,
  de: `${x.a} ${x.b}`.replace(/\s+/g, ' '),
  zh: x.zh,
  fx: CARD_FX[x.id].fx,
  apply: CARD_FX[x.id].apply,
}));

export const CHARM_BY_ID: Record<string, CharmDef | SlangDef> = Object.fromEntries([...CARDS, ...SLANG].map((c) => [c.id, c]));

/** Kept for the panel: how many picks can be live (one card, plus one slang line from 50). */
export function charmSlots(level: number): number {
  return level < CHARM.from ? 0 : level >= CHARM.slangFrom ? 2 : 1;
}

export function ownsCharm(s: GameState, id: string): boolean {
  const c = CHARM_BY_ID[id];
  if (!c) return false;
  if (c.kind === 'card') return !!s.sayings?.[id];
  return s.level >= CHARM.slangFrom && !!s.slang?.[id];
}

/** 短句卡轮换 (系统审查 2026-11-26): each fight draws one of your collected cards (not the last one when you have
 *  two or more), so the shout keeps being a different sentence. */
export function rotateCard(s: GameState, rng: () => number): void {
  const own = CARDS.filter((c) => ownsCharm(s, c.id)).map((c) => c.id);
  if (!own.length) return;
  const pool = own.length > 1 ? own.filter((id) => id !== s.flags.cardRot) : own;
  s.flags.cardRot = pool[Math.floor(rng() * pool.length)];
}

/** The pick of each kind: this fight's drawn card; the chosen slang line, else the first one owned. */
export function charmPick(s: GameState, kind: CharmKind): CharmDef | null {
  const rot = s.flags.cardRot as string | undefined;
  if (kind === 'card' && rot && ownsCharm(s, rot)) return CHARM_BY_ID[rot];
  const chosen = (s.charms ?? []).find((id) => CHARM_BY_ID[id]?.kind === kind && ownsCharm(s, id));
  if (chosen) return CHARM_BY_ID[chosen];
  return [...CARDS, ...SLANG].find((c) => c.kind === kind && ownsCharm(s, c.id)) ?? null;
}

/** The charms live in this fight: the 「短句」 / 「俚语」 skill carried, with its pick. */
export function equippedCharms(s: GameState, carried?: { saying: boolean; slang: boolean }): CharmDef[] {
  const c = carried ?? { saying: s.level >= CHARM.from, slang: s.level >= CHARM.slangFrom };
  const out: CharmDef[] = [];
  const card = c.saying ? charmPick(s, 'card') : null;
  const slang = c.slang ? charmPick(s, 'slang') : null;
  if (card) out.push(card);
  if (slang) out.push(slang);
  return out;
}

/** Choose the pick for its skill (one card, one slang line). Choosing the current pick clears it. */
export function equipCharm(s: GameState, id: string): void {
  const c = CHARM_BY_ID[id];
  if (!c || !ownsCharm(s, id)) return;
  const cur = (s.charms ?? []).filter((x) => ownsCharm(s, x));
  if (cur.includes(id)) s.charms = cur.filter((x) => x !== id);
  else s.charms = [...cur.filter((x) => CHARM_BY_ID[x].kind !== c.kind), id];
}

export function grantSlang(s: GameState, id: string): boolean {
  if (!SLANG.some((x) => x.id === id)) return false;
  s.slang ??= {};
  const first = !s.slang[id];
  s.slang[id] = (s.slang[id] ?? 0) + 1;
  return first;
}

/** Slang owed by finished side quests, handed out once the player reaches 50 (Konrad 补发). */
export function slangOwed(s: GameState, questDone: (id: string) => boolean): string[] {
  if (s.level < CHARM.slangFrom) return [];
  const out: string[] = [];
  const owed: Array<[string, string]> = [['konrad', 'wurst'], ['lina', 'daumen']];
  for (const [q, id] of owed) if (questDone(q) && !s.slang?.[id]) out.push(id);
  return out;
}

export function berlinHour(t = Date.now()): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: 'numeric', hour12: false }).format(new Date(t));
  return Number(h) % 24;
}

export interface ShoutResult {
  ok: boolean;
  /** Typed right but the slang's situation was wrong. */
  backfire?: boolean;
  /** 'curse' = break the monster's curse now. */
  special?: 'curse';
  text: string;
  /** The shout spent the turn (before 33). */
  turn: boolean;
}

/** Shout a charm: typed `input` against its sentence. Once per fight, right or wrong (暂定). */
export function shoutCharm(s: GameState, fx: { charm?: CharmFx }, id: string, input: string, ctx: CharmCtx): ShoutResult {
  const c = CHARM_BY_ID[id];
  const f = (fx.charm ??= { used: [] });
  const turn = s.level < CHARM.bonusFrom;
  if (!c || f.used.includes(id)) return { ok: false, text: '这句本场已经喊过了。', turn: false };
  f.used.push(id);
  if (normalize(input).replace(/\s+/g, ' ').trim() !== normalize(c.de).replace(/\s+/g, ' ').trim()) return { ok: false, text: `没喊对：「${c.de}」`, turn };
  if (c.kind === 'slang' && !(c as SlangDef).fits(ctx)) {
    f.backfire = true;
    return { ok: true, backfire: true, text: `「${c.de}」用错了场合（${c.when}才管用）：没生效，本场下一次答错伤害 +50%。`, turn };
  }
  const r = c.apply(f, s);
  if (r === 'curse') return { ok: true, special: 'curse', text: `「${c.de}」——咒文碎了。`, turn };
  return { ok: true, text: `「${c.de}」——${r ?? c.fx}。`, turn };
}
