// 精英三选一：这一趟的强化 (1.0.119, Lucas 2026-12-25 选 1; 游戏设计 六「精英三选一：这一趟的强化」).
// After a field elite falls you pick one of three boons. A boon only works on this trip: a bonfire rest clears it. Every
// one is set off by German you get right (a hinted answer sets off nothing), and each changes what you go for: which
// monsters you pick (专打), how you answer (深刻, 压轴 …), how careful you are (有货, 背水 …).
//
// What it is not: 连斩 (run.ts) is the plain reward for staying out; 裂隙 blessings (rift.ts) are passive numbers inside
// the rift; talents, 言石 and legendary gear are for good. None of the boons adds damage: scripts/simBoons.ts showed that
// an at-level monster falls to one or two right answers anyway, so 「伤害翻倍」 changed nothing.
//
// At most HOLD of them: one more pushes the oldest out, so a long trip keeps changing even when you never rest (since
// 1.0.68 right answers cost no HP, so a careful player hardly ever has to).

import { articlesOf } from './bothRight';
import { count as itemCount, addItem, cap as itemCap, itemsOpen, type Consumable } from './items';
import { CONFIG } from './config';
import { rhythmDue, rhythmState } from './elite';
import { WORDS } from '../data/words';
import type { Rng } from './rng';
import type { GameState } from './state';
import type { Word } from './types';
import type { Battle, LogLine } from './combat';
import { has } from './unlocks';

export type BoonId = 'hunt' | 'carve' | 'finish' | 'ink' | 'hard' | 'edge' | 'guard' | 'gear' | 'lure' | 'gold' | 'find';
/** 专打: what it is after. On the map a word shows only its meaning, so for der / die / das you have to know which is which. */
export type HuntKind = 'der' | 'die' | 'das' | 'v' | 'due';

export interface Boon {
  id: BoonId;
  /** 1, or 2 once the same one was picked again. */
  lv: number;
  /** 专打: which monsters. */
  k?: HuntKind;
  /** How far it is: kills in a row (专打), right answers in a row (护身, 有货, 引怪), clean wins in a row (捡漏) … */
  n?: number;
  /** Earned and waiting to go off (深刻: this win; 护身: the next hit; 有货: the next elite's chest; 引怪: the next elite). */
  on?: boolean;
}

export interface TripSave {
  /** Oldest first. */
  held: Boon[];
  /** The three on offer, until one is picked (kept in the save, so a reload does not lose the pick). */
  offer?: Boon[];
}

export const HOLD = 3;
export const MAX_LV = 2;
/** All boon XP on one win together: at most ×3. */
export const XP_CAP = 3;
/** 「都不要」 pays this many kills' gold. */
export const SKIP_KILLS = 6;
/** 专打 offers der / die / das / 动词 only if at least this share of the region's words is of it. */
const HUNT_SHARE = 0.12;
/** 专打: the third in a row pays. */
export const HUNT_RUN = 3;
/** 背水: a hit on you is this much heavier (in a turn-based fight only a wrong answer lets one through). */
export const EDGE_HURT = 1;

type Group = 'who' | 'how' | 'care';

interface BoonDef {
  zh: string;
  /** 打谁 / 怎么答 / 别出错: at most two of the three on offer come from one group. */
  group: Group;
  /** The strength at level I and II (what it means is in `text`). */
  v: [number, number];
  /** Used up when it goes off: never offered while you hold it, no level II. */
  once?: boolean;
  text: (v: number, b: Boon) => string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** 翻倍 for ×2, else ×n. */
const times = (x: number) => (x === 2 ? '翻倍' : ` ×${x}`);
const HUNT_ZH: Record<HuntKind, string> = { der: ' der 词', die: ' die 词', das: ' das 词', v: '动词', due: '带「!」的' };

export const BOONS: Record<BoonId, BoonDef> = {
  hunt: { zh: '专打', group: 'who', v: [2, 2], text: (_v, b) => `${b.lv >= 2 ? '每打' : '连打'} ${HUNT_RUN} 只${HUNT_ZH[b.k ?? 'der']}，第 ${HUNT_RUN} 只经验翻倍${b.lv >= 2 ? '（中间打别的也不断）' : ''}` },
  carve: { zh: '深刻', group: 'how', v: [6, 4], text: (v) => `每写对 ${v} 道铭刻（Q）的题，这一场经验翻倍` },
  // 1.0.122: +50 % / ×2 before. More of the answers are written since then, so 言灵 fills faster and a finisher ends about 28 %
  // of the fights instead of 20 % (scripts/simBoons.ts): each one pays a little less, the whole stays the same.
  finish: { zh: '压轴', group: 'how', v: [0.4, 0.7], text: (v) => `终结技（F）写对，这一场经验 +${pct(v)}` },
  ink: { zh: '满墨', group: 'how', v: [1, 2], text: (v) => `写对一题，言灵多攒 ${v} 点` },
  hard: { zh: '硬骨头', group: 'how', v: [0.1, 0.2], text: (v) => `难题答对，回 ${pct(v)} 生命` },
  edge: { zh: '背水', group: 'care', v: [0.15, 0.25], text: (v) => `经验 +${pct(v)}，挨打掉血加倍` },
  guard: { zh: '护身', group: 'care', v: [5, 3], text: (v) => `每连对 ${v} 题，挡掉下一次挨打` },
  gear: { zh: '有货', group: 'care', v: [8, 8], once: true, text: (v) => `连对 ${v} 题，下一个精英宝箱必有装备（用一次）` },
  lure: { zh: '引怪', group: 'care', v: [8, 8], once: true, text: (v) => `连对 ${v} 题，下一只精英马上来（用一次）` },
  gold: { zh: '发财', group: 'care', v: [2, 3], text: (v) => `一题没错打赢，金币${times(v)}` },
  find: { zh: '捡漏', group: 'care', v: [4, 3], text: (v) => `连着 ${v} 场一题没错，捡到一张纸条或一片药` },
};

export const BOON_IDS = Object.keys(BOONS) as BoonId[];

const val = (b: Boon) => BOONS[b.id].v[b.lv >= 2 ? 1 : 0];

/** 「专打 der」, 「背水 II」. */
export function boonName(b: Boon): string {
  const base = b.id !== 'hunt' ? BOONS[b.id].zh : `专打${b.k === 'v' ? '动词' : b.k === 'due' ? '「!」' : ` ${b.k}`}`;
  return b.lv >= 2 ? `${base} II` : base;
}

export function boonText(b: Boon): string {
  return BOONS[b.id].text(val(b), b);
}

/** Progress for its chip: 「6/10」 while it counts, 「✓」 once it waits to go off, '' for the ones that count nothing. */
export function boonProgress(b: Boon): string {
  if (b.on) return '✓';
  if (b.id === 'hunt') return `${b.n ?? 0}/${HUNT_RUN}`;
  if (['carve', 'guard', 'gear', 'lure', 'find'].includes(b.id)) return `${b.n ?? 0}/${val(b)}`;
  return '';
}

export const heldBoons = (s: Pick<GameState, 'trip'>): Boon[] => s.trip?.held ?? [];

/** The boons at work in this fight (none in the 裂隙, a dungeon, a lesson or a boss talk: the controller marks the fight). */
function at(s: GameState, b: Battle): Boon[] {
  return b.trip ? heldBoons(s) : [];
}

const hit = (b: Battle, x: Boon) => void (b.boonHit ??= []).push(x.id);

// ── The pick ─────────────────────────────────────────────────────────────────────────────────────────

/** 专打: is this word of that kind? der / das Laptop is both. (A 复数怪 is a die, whatever its word is.) */
export function isKind(w: Word, k: HuntKind): boolean {
  if (k === 'due') return false;
  return k === 'v' ? w.pos === 'v' : articlesOf(w).includes(k);
}

/** The kinds worth hunting where you are: enough of the region's words are of that kind (「!」 always is). */
export function huntKinds(region: number): HuntKind[] {
  const ws = WORDS.filter((w) => (w.region ?? 1) === region && !w.tutorial && w.family !== 'truhe');
  return (Object.keys(HUNT_ZH) as HuntKind[]).filter((k) => k === 'due' || ws.filter((w) => isKind(w, k)).length >= ws.length * HUNT_SHARE);
}

const same = (a: Boon, b: Boon) => a.id === b.id && a.k === b.k;

/** Three different boons (four with 招惹 on a weapon, gearlines.ts), at most two of one group; one you hold already comes as
 *  its level II. Kept in the save. */
export function rollOffer(s: GameState, rng: Rng, n = 3): Boon[] {
  const held = heldBoons(s);
  const kinds = huntKinds(s.region ?? 1);
  const pool: Boon[] = [];
  for (const id of BOON_IDS) {
    const mine = held.filter((b) => b.id === id);
    if (id === 'hunt') {
      // One 专打 on the table at a time: the one you hold (as II) or a kind of this region you don't.
      const up = mine.filter((b) => b.lv < MAX_LV);
      const fresh = kinds.filter((k) => !mine.some((b) => b.k === k));
      const all: Boon[] = [...up.map((b) => ({ id, lv: b.lv + 1, k: b.k })), ...fresh.map((k) => ({ id, lv: 1, k }))];
      if (all.length) pool.push(all[Math.floor(rng() * all.length)]);
    } else if (!mine.length) pool.push({ id, lv: 1 });
    else if (!BOONS[id].once && mine[0].lv < MAX_LV) pool.push({ id, lv: mine[0].lv + 1 });
  }
  const out: Boon[] = [];
  while (out.length < n && pool.length) {
    const b = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (out.filter((x) => BOONS[x.id].group === BOONS[b.id].group).length < 2) out.push(b);
  }
  s.trip = { held, offer: out };
  return out;
}

/** The held boon a new pick would push out (null: there is room, or it only raises one you hold). */
export function pushedOut(s: GameState, pick: Boon): Boon | null {
  const held = heldBoons(s);
  if (held.some((b) => same(b, pick)) || held.length < HOLD) return null;
  return held[0];
}

/** Take one of the three. Returns the one it pushed out, if any. */
export function takeBoon(s: GameState, i: number): { got: Boon; out: Boon | null } | null {
  const got = s.trip?.offer?.[i];
  if (!got) return null;
  const out = pushedOut(s, got);
  const mine = heldBoons(s).find((b) => same(b, got));
  // Raised: it keeps its count and becomes the newest, so a favourite can be kept going.
  const held = heldBoons(s).filter((b) => b !== mine && b !== out);
  held.push(mine ? { ...mine, lv: got.lv } : { ...got });
  s.trip = { held };
  return { got, out };
}

export function skipGold(s: Pick<GameState, 'level'>): number {
  return SKIP_KILLS * CONFIG.gold.perKill(s.level);
}

/** 「都不要」: some gold, the boons you hold stay as they are. */
export function skipBoons(s: GameState): number {
  if (!s.trip?.offer) return 0;
  const g = skipGold(s);
  s.gold += g;
  s.trip = { held: heldBoons(s) };
  return g;
}

/** A bonfire rest ends the trip, and so does a fall. Returns what you held. Three cards not picked yet stay on offer (a
 *  fight can start before they show), for the trip that begins now. */
export function clearBoons(s: GameState): Boon[] {
  const had = heldBoons(s);
  const offer = s.trip?.offer?.map((b) => ({ ...b, lv: 1 }));
  if (offer) s.trip = { held: [], offer };
  else delete s.trip;
  return had;
}

/** Off the 回响 again: the ones that came back are the older ones; the same boon twice keeps the higher level. Returns
 *  those you have again (one more than HOLD in all, and the oldest has no room). */
export function returnBoons(s: GameState, back: Boon[]): Boon[] {
  const now = heldBoons(s);
  const all = [...back.filter((b) => !now.some((x) => same(x, b))), ...now.map((x) => ({ ...x, lv: Math.max(x.lv, ...back.filter((b) => same(x, b)).map((b) => b.lv)) }))];
  const held = all.slice(-HOLD);
  s.trip = { ...s.trip, held };
  return back.filter((b) => held.some((x) => same(x, b)));
}

const drop = (s: GameState, x: Boon) => void (s.trip = { ...s.trip, held: heldBoons(s).filter((b) => b !== x) });

// ── In a fight (combat.ts asks these at the right moment) ─────────────────────────────────────────────

export interface BoonAnswer {
  ok: boolean;
  /** With a 提示纸条: right, but it sets off nothing. */
  hinted?: boolean;
  /** Typed by the player (会写). */
  written?: boolean;
  /** A 难题. */
  hard?: boolean;
  inscribed?: boolean;
  /** 终结技. */
  finisher?: boolean;
  /** Right answer, wrong stance. */
  slip?: boolean;
}

/** After an answer: the streaks, 深刻, 压轴, 满墨, 硬骨头. Returns the extra 言灵 and the share of HP to heal. */
export function boonsOnAnswer(s: GameState, b: Battle, a: BoonAnswer, log: LogLine[]): { res: number; heal: number } {
  const out = { res: 0, heal: 0 };
  if (!a.ok || a.slip || a.hinted) b.unclean = true;
  const right = a.ok && !a.hinted;
  if (right && a.finisher) b.finisherOk = true;
  for (const x of at(s, b)) {
    const v = val(x);
    switch (x.id) {
      case 'guard':
      case 'gear':
      case 'lure':
        if (x.on) break; // earned: a miss no longer takes it back
        if (!a.ok) x.n = 0;
        else if (right) {
          x.n = (x.n ?? 0) + 1;
          if (x.n < v) break;
          x.n = 0;
          x.on = true;
          hit(b, x);
          log.push({ text: `${boonName(x)}：连对 ${v} 题。${x.id === 'guard' ? '下一次挨打不掉血。' : x.id === 'gear' ? '下一个精英宝箱必有装备。' : '下一只精英马上来。'}`, tone: 'good' });
        }
        break;
      case 'carve':
        if (!right || !a.inscribed || x.on) break;
        x.n = (x.n ?? 0) + 1;
        if (x.n < v) break;
        x.n = 0;
        x.on = true;
        hit(b, x);
        log.push({ text: `${boonName(x)}：${v} 道铭刻题了，这一场经验翻倍。`, tone: 'good' });
        break;
      case 'finish':
        if (!right || !a.finisher) break;
        hit(b, x);
        log.push({ text: `${boonName(x)}：这一场经验 +${pct(v)}。`, tone: 'good' });
        break;
      case 'ink':
        if (!right || !a.written) break;
        out.res += v;
        break;
      case 'hard':
        if (!right || !a.hard) break;
        out.heal += v;
        hit(b, x);
        break;
    }
  }
  return out;
}

/** 护身 takes this hit. */
export function boonBlocks(s: GameState, b: Battle, log: LogLine[]): boolean {
  const g = at(s, b).find((x) => x.id === 'guard' && x.on);
  if (!g) return false;
  g.on = false;
  hit(b, g);
  log.push({ text: `${boonName(g)}：这一下没掉血。`, tone: 'good' });
  return true;
}

/** 背水: how much heavier a hit on you is. */
export function boonHurt(s: GameState, b: Battle): number {
  return at(s, b).some((x) => x.id === 'edge') ? 1 + EDGE_HURT : 1;
}

/** 一题没错: no wrong answer, no wrong stance, no hint. */
export const cleanWin = (b: Battle): boolean => !b.unclean;

export interface BoonWin {
  xp: number;
  gold: number;
  /** 捡漏. */
  item: Consumable | null;
  /** The boons that went off, by name. */
  names: string[];
  /** 引怪 was one of them: the next elite is owed now. */
  lured?: boolean;
}

/** A monster is beaten: its XP and gold factors, 专打 and 捡漏 counted. Elite parts and pack mates never break a 专打 (you did
 *  not pick them). */
export function boonsOnWin(s: GameState, b: Battle, rng: Rng, opts: { pack?: boolean } = {}): BoonWin {
  const out: BoonWin = { xp: 1, gold: 1, item: null, names: [] };
  const clean = cleanWin(b);
  for (const x of at(s, b)) {
    const v = val(x);
    const paid = () => out.names.push(boonName(x));
    switch (x.id) {
      case 'hunt': {
        const k = x.k ?? 'der';
        const mine = !b.phrase && !b.letterMon && (k === 'due' ? b.kind === 'due' : b.pluralMon ? k === 'die' : isKind(b.word, k));
        if (!mine) {
          if (!opts.pack && !b.elite && x.lv < 2) x.n = 0;
          break;
        }
        x.n = (x.n ?? 0) + 1;
        if (x.n < HUNT_RUN) break;
        x.n = 0;
        out.xp += v - 1;
        paid();
        break;
      }
      case 'carve':
        if (!x.on) break;
        x.on = false;
        out.xp += 1;
        paid();
        break;
      case 'finish':
        if (!b.finisherOk) break;
        out.xp += v;
        paid();
        break;
      case 'edge':
        out.xp += v;
        break;
      case 'gold':
        if (!clean) break;
        out.gold += v - 1;
        paid();
        break;
      case 'find':
        x.n = clean ? (x.n ?? 0) + 1 : 0;
        if (x.n < v) break;
        x.n = 0;
        out.item = findItem(s, rng);
        if (out.item) paid();
        break;
    }
  }
  out.xp = Math.min(XP_CAP, out.xp);
  return out;
}

/** 捡漏: whichever of the two you have less of (none when both are full). */
function findItem(s: GameState, rng: Rng): Consumable | null {
  if (!itemsOpen(s)) return null;
  const room = (['hint', 'tablet'] as Consumable[]).filter((k) => itemCount(s, k) < itemCap(s, k));
  if (!room.length) return null;
  const [h, t] = [itemCount(s, 'hint'), itemCount(s, 'tablet')];
  const k: Consumable = room.length === 1 ? room[0] : h === t ? room[rng() < 0.5 ? 0 : 1] : h < t ? 'hint' : 'tablet';
  return addItem(s, k) ? k : null;
}

/** 引怪, once earned: the count to the next elite is full at once, so the next refill sends it. While one is owed already it
 *  waits, or it would be spent for nothing. Returns its name when it went off. */
export function boonLure(s: GameState): string | null {
  const x = heldBoons(s).find((y) => y.id === 'lure' && y.on);
  if (!x || rhythmDue(s)) return null;
  s.flags.eliteTick = rhythmState(s).need;
  drop(s, x);
  return boonName(x);
}

/** 有货, earned: the next elite's chest is sure to hold a piece of gear. */
export const gearReady = (s: GameState): boolean => heldBoons(s).some((x) => x.id === 'gear' && x.on);

/** … and used up on it. Returns its name. */
export function spendGear(s: GameState): string | null {
  const x = heldBoons(s).find((y) => y.id === 'gear' && y.on);
  if (!x) return null;
  drop(s, x);
  return boonName(x);
}

/** The pick opens with the first elites (9 级). */
export const boonsOpen = (s: Pick<GameState, 'level'>): boolean => has(s.level, 'elite');
