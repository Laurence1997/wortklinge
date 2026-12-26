import { runEnd, runMult } from './run';
import { boonLure, boonsOnWin, clearBoons, gearReady, heldBoons, returnBoons, spendGear, type Boon, type BoonWin } from './boons';
import { dropStack, gearOnWin, HARVEST_CAP } from './gearfx';
import { CHALLENGE_CFG, noteFirstTry } from './challenge';
import { pityOrange, setOn } from './forge';
import { SET } from './sets';
import { quickFightXp, type Battle } from './combat';
import { CONFIG, levelGapMult } from './config';
import { makeItem, rollQuality } from './loot';
import { markUnidentified } from './identify';
import type { Rng } from './rng';
import { flushSkill, recordKill, type KillOutcome } from './srs';
import { addGearKill, addXp, affixTotal, maxHp, now, rollDay, shardRegion, todayLog, type GameState, type LevelUpResult } from './state';
import type { Item } from './types';
import { has } from './unlocks';
import { rollItemDrops, type Consumable } from './items';
import { CONJ } from '../data/verbs';
import { bigWood, CHEST_RATE, dropLuck, rollEliteChest, type EliteLuck, type HeldChest } from './chest';
import { noticeById } from './gram/notice';
import { c1ArticleAllRight, c1Hard, C1_CFG } from './c1';
import { noteKill } from './elite';

export interface WinResult {
  xp: number;
  gold: number;
  kill: KillOutcome;
  levelUp: LevelUpResult;
  /** Gear on the ground: only before the elites open (3–8 级, 1.0.118) and the lesson's green pen. */
  drop: Item | null;
  /** 物品栏 drops (纸条 / 药片), already added to the counts. */
  items: Consumable[];
  chest: HeldChest | null;
  bagFull: boolean;
  echoRecovered: { gold: number; xp: number; boons?: Boon[] } | null;
  /** A due review monster: paid ×1.5 XP and an extra shard. */
  review: boolean;
  /** 0.4: the gear tier this kill reached, when it went up. */
  gearUp: number | null;
  /** 残句 (0.5): the short-saying card it dropped (first = new in the collection). */
  card?: { id: string; first: boolean };
  /** 精英 2.0: the 三词合击 bonus paid on this part (xp, gold), when it was written right. */
  combo?: { xp: number; gold: number };
  /** 精英三选一 (1.0.119): what the boons of this trip did on this win (already in xp, gold and the item counts). */
  boons?: BoonWin;
  /** 武器出词条 (1.0.125): what the lines of your weapons paid on this win, in words (already in xp, gold and the shards). */
  lines?: string[];
}

/** What this fight showed about its word, for recordKill. */
const killOpts = (b: Battle) => ({ used: b.usedOk, flaw: b.flawed || b.hinted, typed: (b.writeOk ?? 0) > 0, wrongs: b.wrongs });

/** What the fight did for the chest that falls: no question missed, a short card or a slang line used in it. */
export const eliteLuck = (b: Battle): EliteLuck => ({ clean: !b.elite?.slips && !b.wrongs, mult: (1 + (b.fx.charm?.drop ?? 0)) * (b.fx.charm?.eliteGear ?? 1) });

/** 归名独占画面 (1.0.108): does this kill bring the word's name back (归名 or 斩杀)? Asked right after the blow, before the
 *  kill is settled, so the stage can keep the monster standing for its moment. Changes nothing: a dry run on a copy. */
export function bringsNameBack(s: GameState, b: Battle): boolean {
  if (b.outcome !== 'win' || b.phrase || b.cutPend) return false;
  if (b.cutReady || (b.word.id === 'brot' && !s.flags.brotDone)) return true;
  if (b.notice && noticeById(b.notice.id)?.kind === 'article') return false; // ends at 半名 (applyWin)
  const p = s.words[b.word.id];
  if (!p) return false;
  return recordKill({ ...s, words: { [b.word.id]: { ...p } } }, b.word, b.lastKillTyped, b.slipped, now(s), killOpts(b)).guiming;
}

export function applyWin(s: GameState, b: Battle, rng: Rng, opts: { heal?: boolean; pack?: boolean } = {}): WinResult {
  rollDay(s);
  const t = now(s);
  const log = todayLog(s);
  const w = b.word;
  const wasNew = b.kind === 'new';
  // 残句: a sentence is not a word — nothing goes into the wordbook; its card drops instead.
  const kill: KillOutcome = b.phrase ? { kind: 'new', from: 0, to: 0, guiming: false, needsTypedFinal: false } : recordKill(s, w, b.lastKillTyped, b.slipped, t, killOpts(b));
  // 审查修订 B4: an article-pack word ends at 半名; its 归名 comes from a context question written right later.
  if (b.notice && noticeById(b.notice.id)?.kind === 'article' && !b.phrase && s.words[w.id] && !s.words[w.id].retired && (kill.guiming || s.words[w.id].stage < 2)) {
    const p = s.words[w.id];
    p.stage = 2;
    p.artHalf = true;
    p.due = t + CONFIG.srs.respawn;
    kill.to = 2;
    kill.guiming = false;
  }
  // 审查修订 D3: a plural crowd written out cleanly twice retires too (it stops coming back).
  if (b.pluralMon && b.lastKillTyped && !b.flawed && !b.hinted && s.words[w.id]) s.words[w.id].plOk = (s.words[w.id].plOk ?? 0) + 1;
  let card: WinResult['card'];
  if (b.phrase?.cardId) {
    s.sayings ??= {};
    card = { id: b.phrase.cardId, first: !s.sayings[b.phrase.cardId] };
    s.sayings[b.phrase.cardId] = (s.sayings[b.phrase.cardId] ?? 0) + 1;
  } else {
    flushSkill(s, w, b);
    if (b.hinted && s.words[w.id]) s.words[w.id].hinted = true;
    // 挑战怪: written right unseen → 待验证 from tomorrow, now that the kill made its entry.
    if (b.pendOnWin && s.words[w.id] && !s.words[w.id].pend && !s.words[w.id].retired) s.words[w.id].pend = t;
  }
  if (!b.tutorial && !b.trial && !b.phrase && !b.isEcho) noteFirstTry(s, b.firstTry);
  // 告示怪 / 信件怪 (1.0.35): every question right, none missed → read; it doesn't come back.
  if (b.letterMon && b.notice && !b.notice.miss) (s.lettersDone ??= {})[b.notice.id] = t;

  let xp = b.kind === 'new' ? CONFIG.xp.newMonster : b.kind === 'due' ? CONFIG.xp.dueMonster : CONFIG.xp.shadowMonster;
  // C1 fields (161+, Lucas 2026-11-28「按推荐」): a known word there pays at least the due rate, even as a shadow
  // (the kill still records as a shadow: no step on the ladder). src/core/c1.ts. An elite's words too (1.0.118): it comes
  // after every 10–15 monsters, with words you know when there is nothing else, and knowing more must not pay less.
  if ((b.c1 || b.elite) && b.kind !== 'new') xp = Math.max(xp, CONFIG.xp.dueMonster);
  // C1 文章: an unread C1 article answered all right pays as a new word ×1.75 (the 挑战怪 rate), once per article.
  const c1Art = !b.tutorial && !b.trial && !b.phrase && !b.isEcho && c1ArticleAllRight(s, b);
  if (c1Art) {
    xp = CONFIG.xp.newMonster;
    (s.articlesDone ??= {})[b.notice!.id] = t;
    b.c1Article = true;
  }
  // 2026-11-24: only 复习怪 pay the review bonus; a learning respawn (认 → 用 → 写, minutes later) pays as due.
  // 审查修订: 复习怪 pay like normal monsters (the bonus moved to context reviews answered on time); 越久越肥 only
  // adds HP, not reward.
  const rv = b.kind === 'due' && !!b.reviewMon;
  const overdueMult = 1;
  xp *= overdueMult;
  if (b.lastKillTyped) xp *= CONFIG.xp.typedKillMult;
  // Strong verbs (nehmen → nimmt) are harder to conjugate: ×1.3 once conjugation is unlocked.
  if (w.pos === 'v' && CONJ[w.de]?.strong && has(s.level, 'conjugation')) xp *= CONFIG.xp.strongVerbMult;
  const gap = levelGapMult(s.level, b.monster.lvl);
  xp = gap === 0 ? 1 : xp * gap;
  xp *= 1 + Math.min(0.3, affixTotal(s, 'xp'));
  if (b.cursed) xp *= CONFIG.curse.xpMult;
  // 场景精英: each part pays what its word pays as a normal monster, ×1.2.
  if (b.elite) xp *= CONFIG.elite.rewardMult;
  // 精英 2.0 三词合击 written right: this (last) part pays +50%.
  const comboMult = b.eliteCombo === 'ok' ? 1 + CONFIG.elite.comboBonus : 1;
  xp *= comboMult;
  // 挑战怪开场 (1.0.103): a never-met 挑战怪 pays ×1.75 only when it was named right at once (不认识 → a normal new word).
  if ((b.challenge && (!b.challengeDirect || b.cutPend)) || c1Art) xp *= CHALLENGE_CFG.xpMult;
  // C1 野怪出难题 (Lucas 2026-12-09「按推荐」): a known word in a C1 field asks one step harder (src/core/c1.ts).
  if (c1Hard(b) && b.c1Up && !b.whispered) xp *= C1_CFG.hardXpMult; // not when a 低语 turned it back into an easy one
  // 审查修订 C7: a pack member pays ×0.7 of a lone monster (less HP each, and 齐鸣 hits two).
  if (opts.pack && !b.elite) xp *= CONFIG.pack.xpMult;
  xp *= quickFightXp(s, b); // 天赋「一气呵成」
  xp *= 1 + (b.fx.charm?.xp ?? 0); // 秘术 Übung macht den Meister.
  xp *= runMult(s); // 连斩 (src/core/run.ts): fights won in a row since the last healing rest
  const boon = boonsOnWin(s, b, rng, { pack: opts.pack }); // 这一趟的强化 (src/core/boons.ts)
  const lines = gearOnWin(s, b); // 武器的词条 (src/core/gearfx.ts)
  xp *= Math.min(HARVEST_CAP, boon.xp + lines.xp);
  if (b.tutorial === 'loss') xp = 0;
  if (b.presumed && b.cutReady) xp = 0; // 快速通道: a 推定会 word named at once pays shards only
  xp = Math.round(xp);
  const comboXp = comboMult > 1 ? xp - Math.round(xp / comboMult) : 0;

  let gold = CONFIG.gold.perKill(b.monster.lvl);
  gold = Math.round(gold * overdueMult * (b.elite ? CONFIG.elite.rewardMult : 1));
  gold = Math.round(gold * comboMult);
  if (b.fx.stimmt) gold *= 2;
  // 俚语 Schwein gehabt!: this monster's gold and shards doubled (1.0.118; its drops before).
  const schwein = !!s.flags.schweinNext && b.tutorial !== 'loss';
  if (schwein) {
    gold *= 2;
    delete s.flags.schweinNext;
  }
  gold = Math.round(gold * (1 + (b.fx.charm?.gold ?? 0))); // 秘术 Zeit ist Geld.
  gold = Math.round(gold * runMult(s) * Math.min(HARVEST_CAP, boon.gold + lines.gold) * (setOn(s, 'goldUp') ? 1 + SET.gold : 1)); // 连斩, 这一趟的强化, 词条, 套装 4 件
  const comboGold = comboMult > 1 ? gold - Math.round(gold / comboMult) : 0;
  if (b.fx.nextHalt) s.flags.nextHalt = true;
  let echoRecovered: WinResult['echoRecovered'] = null;
  if (s.echo && s.echo.wordId === w.id) {
    echoRecovered = { gold: s.echo.gold, xp: s.echo.xp, boons: s.echo.boons && returnBoons(s, s.echo.boons) };
    gold += s.echo.gold;
    xp += s.echo.xp;
    s.echo = null;
  }
  s.gold += gold;
  const levelUp = addXp(s, xp);

  if (wasNew && !b.phrase) {
    s.daily.newCount += 1;
    log.newWords += 1;
  }
  if (b.kind === 'due') s.daily.dueSpawned += 1;
  if (kill.guiming) log.guiming += 1;
  log.kills += 1;
  s.stats.kills += 1;
  // 碎片 count from Lv1, but a tier-up is only announced once gear opens (Lv3, 节奏表).
  const gearUpRaw = b.tutorial === 'loss' ? null : addGearKill(s, b.phrase ? s.region ?? 1 : shardRegion(s, w.region ?? 1), rng(), (1 + (b.cursed ? CONFIG.curse.shards : 0) + (b.fx.charm?.shard ?? 0)) * (schwein ? 2 : 1) + lines.shards);
  const gearUp = has(s.level, 'gear') ? gearUpRaw : null;

  // 装备从哪里来 (1.0.118, Lucas 2026-12-25「精英怪宝箱才可能掉装备」): from 9 级 on a plain monster drops no gear, it comes
  // out of the elites' chests (src/core/chest.ts). Before that, with no elites yet, one kill in ten, and always the green
  // pen of the gear lesson.
  const luck = dropLuck(s) * (1 + (b.fx.charm?.drop ?? 0)); // 掉宝率, 秘术 Viel Glück!
  let drop: Item | null = null;
  let bagFull = false;
  const firstGreen = !s.flags.firstGreen;
  if (has(s.level, 'gear') && b.tutorial !== 'loss' && (firstGreen || (!has(s.level, 'elite') && rng() < CONFIG.loot.smallDropRate * luck))) {
    const maxQ = has(s.level, 'purple') ? 'orange' : 'green';
    let q = rollQuality(rng, maxQ, firstGreen ? 'green' : undefined);
    if (q === 'white' && b.lastKillTyped && rng() < 0.15) q = 'green'; // 学习加成: a typed kill
    q = pityOrange(s, q, maxQ);
    drop = makeItem(rng, b.monster.lvl, q, firstGreen ? 'pen' : undefined);
    markUnidentified(s, drop);
    if (firstGreen) s.flags.firstGreen = true;
    if (s.bag.length >= CONFIG.loot.bagSize) {
      bagFull = true;
      drop = null;
    } else s.bag.push(drop);
  }

  // Chests (Lv11+): 宝箱怪 and rare monsters always leave a big wood chest; due kills 5% a forgotten one; others 3% wood.
  // 场景精英 (9 级, so even before Lv11): the last part leaves the elite's own chest, always, and better ones more often when
  // no question of the three parts was missed.
  let chest: HeldChest | null = null;
  if (b.elite) {
    if (b.elite.seg === b.elite.words.length - 1 && b.tutorial !== 'loss') {
      const r = rollEliteChest(s, b.monster.lvl, rng, { ...eliteLuck(b), sure: !!b.trip && gearReady(s) });
      if (r.why === 'sure') boon.names.push(spendGear(s)!); // 有货; not when the chest would have held gear anyway
      chest = { ...r.chest, elite: b.elite.scene };
    }
  } else if (has(s.level, 'chests') && b.tutorial !== 'loss' && !b.trial) {
    if (b.flees) chest = bigWood(b.monster.lvl);
    else if (rv && rng() < CHEST_RATE.forgotten) chest = { kind: 'forgotten', ilvl: b.monster.lvl };
    else if (rng() < CHEST_RATE.wood * luck) chest = { kind: 'wood', ilvl: b.monster.lvl };
  }

  // 战后喘口气 (packs heal once, after the whole fight)
  if (opts.heal !== false) postFightHeal(s);
  if (b.fx.charm?.afterHeal) s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * b.fx.charm.afterHeal)); // 秘术 Gute Besserung!
  // 物品栏 (2026-11-22): rolled last, so the earlier rolls keep their order.
  const items = b.tutorial === 'loss' ? [] : rollItemDrops(s, rng, luck);
  // 按节奏 (1.0.118): every monster put down counts toward the next elite, in the fields, the 秘境 and 零号站台, each one
  // of a pack too. Not the elite itself, a lesson, a trial or the rift (it has its own chest every 5 floors).
  if (!b.elite && !b.tutorial && !b.trial && !s.rift) noteKill(s);
  const lure = b.trip ? boonLure(s) : null; // 引怪
  if (lure) {
    boon.names.push(lure);
    boon.lured = true;
  }
  const combo = comboMult > 1 ? { xp: comboXp, gold: comboGold } : undefined;
  const boons = boon.xp > 1 || boon.names.length ? boon : undefined;
  return { xp, gold, kill, levelUp, drop, items, bagFull, echoRecovered, review: rv, chest, gearUp, card, combo, boons, ...(lines.names.length ? { lines: lines.names } : {}) };
}

export interface LossResult {
  lostEcho: { gold: number; xp: number; boons?: Boon[] } | null;
  newEcho: { gold: number; xp: number; boons?: Boon[] } | null;
  /** 叠写: the layers that went with you. */
  stack: number;
}

/** 试玩 12-09 #1: gold you carried away from the last bonfire rest (or the 入学礼); a death never puts it on an echo. */
export function bankedGold(s: GameState): number {
  const v = s.flags.bankGold;
  return typeof v === 'number' ? v : s.gold;
}

/** Remember the gold you have now as carried (a bonfire rest, the 入学礼). */
export function bankGold(s: GameState): void {
  s.flags.bankGold = s.gold;
}

/** Death: learning progress is never lost; unspent gold and XP stay on the word that killed you, where you died.
 *  The scripted Lv4 loss (tutorial 'loss') costs nothing: no echo, gold and XP stay (1.0.11 试玩). */
export function applyLoss(s: GameState, b: Battle, at: { x: number; y: number }): LossResult {
  s.stats.deaths += 1;
  s.combo = 0;
  runEnd(s); // 一趟出门 = 一局: the streak ends with the trip
  const stack = b.trip ? dropStack(s) : 0;
  let lostEcho: LossResult['lostEcho'] = null;
  let newEcho: LossResult['newEcho'] = null;
  if (has(s.level, 'echo') && !b.phrase && b.tutorial !== 'loss') {
    if (s.echo) lostEcho = { gold: s.echo.gold, xp: s.echo.xp, boons: s.echo.boons };
    // 试玩 12-09 #1 (Lucas 按推荐): only the gold earned since the last rest goes on the echo; what you carried away
    // from the bonfire (or got as the 入学礼) stays with you. A save from before this rule counts all of it as carried.
    const banked = Math.min(s.gold, bankedGold(s));
    const lose = s.gold - banked;
    // 精英三选一 (1.0.119): the boons at work in this fight stay on it too (none do in a dungeon, so none are lost there).
    const boons = b.trip && heldBoons(s).length ? clearBoons(s) : undefined;
    newEcho = { gold: lose, xp: s.xp, boons };
    s.echo = { wordId: b.word.id, gold: lose, xp: s.xp, x: at.x, y: at.y, region: s.region ?? 1, ...(boons ? { boons } : {}) };
    s.gold = banked;
    s.xp = 0;
  }
  s.hp = maxHp(s);
  return { lostEcho, newEcho, stack };
}

/** 4 级剧情战败: due on the next plain monster, never on the opening bread or an echo. A player the entry test placed
 *  past Lv4 never gets it (a flag left over from an older version is dropped here). */
export function lossTutorialDue(s: GameState, wordId: string, isEcho = false): boolean {
  if (!s.flags.pendingLoss) return false;
  if (s.placement && s.placement.level > 4) {
    delete s.flags.pendingLoss;
    return false;
  }
  return !isEcho && !(wordId === 'brot' && !s.flags.brotDone);
}

export function postFightHeal(s: GameState): void {
  s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * CONFIG.player.postFightHealPct));
}
