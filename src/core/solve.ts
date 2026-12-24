// 用德语解决问题 (游戏设计 十一「用德语解决问题」, Lucas 2026-12-04「按推荐」): 麻烦事, 线索, 说服对象上地图, 办事.
// Rules only (no AI apart from the persuasion itself). The save keeps `s.solve` (optional; absent = nothing yet).
//
// 麻烦事: choose 说 (a short rule-judged talk), 读 (read a text, then walk to the scene it means and press
// 「就是这儿」) or 打 (win 3 fights in its scene). Tiers: best (every line said the way people say it, or read without the
// Chinese and right on the first try), good (understood, but too short, the wrong du / Sie or a sure slip, or found after
// a wrong scene / with the Chinese), low (fought through). Every line with the grammar of the region adds a little XP. An
// answer that misses the point only shows a model answer, and the line comes again later.
// 线索: a notice with a `goal`, once its monster is beaten, makes every field scene of that region offer
// 「在这儿找」; first try right = iron chest, later = gold.
// 说服对象上地图: persuaded (AI, 21+) = full effect; paid = half effect (discount 10 % / 5 %, soup 50 % / 25 %, a
// shortcut both ways / one way).
// 办事: read a notice (2 questions) → fill a real form → 3 lines at the counter. All right first time = best.

import {
  ERRANDS,
  PERSUADE_SPOTS,
  TROUBLES,
  type Errand,
  type FieldCheck,
  type FormField,
  type PersuadeSpot,
  type SolveLine,
  type Trouble,
} from "../data/solve";
import { NOTICES, type Notice } from "../data/grammar/notices";
import { SCENE_BY_ID, SCENES } from "../data/world";
import { hourGold } from "./classes";
import { CONFIG, xpToNext } from "./config";
import { slipZh } from "./finite";
import { normalize } from "./grading";
import { readings } from "./spoken";
import { addXp, maxHp, now, type GameState, type LevelUpResult } from "./state";

export type Tier = "best" | "good" | "low";

export const SOLVE = {
  /** XP per tier, as a share of the current level. */
  xp: { best: 0.04, good: 0.03, low: 0.02 } as Record<Tier, number>,
  /** On top, for each line answered with the grammar of the region. */
  plusXp: 0.005,
  errandXp: { best: 0.05, good: 0.04 },
  clueXp: 0.02,
  /** Gold, in kills of the current level. */
  goldKills: { good: 5, low: 3 },
  /** 打: wins in the trouble's scene. */
  fightN: 3,
  soupEvery: 60 * 60 * 1000,
  soupHeal: { full: 0.5, half: 0.25 },
  discount: { full: 0.1, half: 0.05 },
  /** Paying instead of persuading: this many hours of gold. */
  payHours: 1.5,
};

export interface SolveSave {
  /** Trouble / errand / clue id → when and how it ended. */
  done: Record<string, { t: number; tier: Tier }>;
  /** Active 读 / 线索 searches: id → wrong scenes tried, Chinese looked at. */
  go?: Record<string, { wrong: number; zh?: boolean; t: number }>;
  /** Active 打: trouble id → wins so far. */
  fight?: Record<string, number>;
  /** Persuasion people: id → full (persuaded) or half (paid). */
  favor?: Record<string, "full" | "half">;
  soupAt?: number;
  /** 小服务 (regions 4–20): spot id → when it was last used. */
  svcAt?: Record<string, number>;
}

export function solveSave(s: GameState): SolveSave {
  return (s.solve ??= { done: {} });
}

export const TROUBLE_BY_ID: Record<string, Trouble> = Object.fromEntries(
  TROUBLES.map((t) => [t.id, t]),
);
export const ERRAND_BY_ID: Record<string, Errand> = Object.fromEntries(
  ERRANDS.map((e) => [e.id, e]),
);
export const CLUE_PREFIX = "clue:";

export function isSolved(s: GameState, id: string): boolean {
  return !!s.solve?.done[id];
}

export function troublesIn(s: GameState, scene: string): Trouble[] {
  return TROUBLES.filter(
    (t) => t.scene === scene && s.level >= t.from && !isSolved(s, t.id),
  );
}

export function errandsIn(s: GameState, scene: string): Errand[] {
  return ERRANDS.filter(
    (e) => e.scene === scene && s.level >= e.from && !isSolved(s, e.id),
  );
}

export function spotsIn(scene: string): PersuadeSpot[] {
  return PERSUADE_SPOTS.filter((p) => p.scene === scene);
}

/** A trouble or errand waits in this scene (the map's「?」). */
export function sceneHasTask(s: GameState, scene: string): boolean {
  return troublesIn(s, scene).length > 0 || errandsIn(s, scene).length > 0;
}

// ---- 读 / 线索: walking to the place ---------------------------------------------------------------

function clueNotice(id: string): Notice | undefined {
  return id.startsWith(CLUE_PREFIX)
    ? NOTICES.find((n) => n.id === id.slice(CLUE_PREFIX.length))
    : undefined;
}

export function goalOf(id: string): string | undefined {
  return TROUBLE_BY_ID[id]?.goal ?? clueNotice(id)?.goal;
}

export function goTitle(id: string): string {
  const t = TROUBLE_BY_ID[id];
  if (t) return `带 ${t.who.split("（")[0]} 去：${t.title}`;
  const n = clueNotice(id);
  return n ? `线索「${n.title}」` : id;
}

export function startGo(s: GameState, id: string, zh: boolean): void {
  const sv = solveSave(s);
  const go = (sv.go ??= {});
  go[id] = { wrong: go[id]?.wrong ?? 0, zh: zh || go[id]?.zh, t: now(s) };
  if (sv.fight) delete sv.fight[id];
}

/** Searches running in this region (the buttons in its field scenes). */
export function activeGoes(s: GameState, region: number): string[] {
  return Object.keys(s.solve?.go ?? {}).filter((id) => {
    const g = goalOf(id);
    return !!g && SCENE_BY_ID[g]?.region === region && !isSolved(s, id);
  });
}

/** 「就是这儿」 in a scene: right ends the search with its tier, wrong counts. */
export function tryGoal(
  s: GameState,
  id: string,
  scene: string,
): { right: boolean; tier?: Tier } {
  const g = s.solve?.go?.[id];
  if (!g) return { right: false };
  if (goalOf(id) !== scene) {
    g.wrong += 1;
    return { right: false };
  }
  const tier: Tier = g.wrong === 0 && !g.zh ? "best" : "good";
  delete s.solve!.go![id];
  return { right: true, tier };
}

/** 线索 (from outcomes): a beaten notice monster with a goal starts its search. */
export function activateClue(s: GameState, noticeId: string): boolean {
  const n = NOTICES.find((x) => x.id === noticeId);
  if (!n?.goal) return false;
  const id = CLUE_PREFIX + n.id;
  if (isSolved(s, id) || s.solve?.go?.[id]) return false;
  startGo(s, id, false);
  return true;
}

// ---- 打 --------------------------------------------------------------------------------------------

export function startFight(s: GameState, id: string): void {
  const sv = solveSave(s);
  (sv.fight ??= {})[id] = sv.fight[id] ?? 0;
  if (sv.go) delete sv.go[id];
}

/** Wins in a scene: troubles fought there move on; returns those that are now finished. */
export function noteWins(
  s: GameState,
  scene: string | undefined,
  n: number,
): Trouble[] {
  const f = s.solve?.fight;
  if (!f || !scene) return [];
  const out: Trouble[] = [];
  for (const id of Object.keys(f)) {
    const t = TROUBLE_BY_ID[id];
    if (!t || t.scene !== scene || isSolved(s, id)) continue;
    f[id] += n;
    if (f[id] >= SOLVE.fightN) {
      delete f[id];
      out.push(t);
    }
  }
  return out;
}

// ---- 说: the rule-judged talk -----------------------------------------------------------------------

/** One answer: did the point come across, was it said the way people say it, with the region's grammar, and what to
 *  tell the player about it (a sure slip, the wrong du / Sie). */
export interface TalkAnswer {
  ok: boolean;
  best: boolean;
  plus: boolean;
  note: string | null;
  input: string;
  line: SolveLine;
}

export interface TalkRun {
  lines: SolveLine[];
  /** How you address them; null = both are fine. */
  you: "du" | "Sie" | null;
  /** Indices still to answer (a missed line goes to the back). */
  queue: number[];
  /** Line index → its answer that counted. */
  said: Record<number, TalkAnswer>;
  /** Every answer so far, for the talk on the page. */
  log: TalkAnswer[];
}

const DU_LINE = /\b(du|dich|dir|dein\w*)\b/i;

/** du with children, friends and people your age (the intro says so), Sie with everyone else. */
export function youWith(t: Trouble | Errand): TalkRun["you"] {
  if (/用 du/.test(t.intro)) return "du";
  return t.talk.some((l) => DU_LINE.test(l.de)) ? null : "Sie";
}

export function startTalk(t: Trouble | Errand): TalkRun {
  return {
    lines: t.talk,
    you: youWith(t),
    queue: t.talk.map((_, i) => i),
    said: {},
    log: [],
  };
}

export function talkLine(run: TalkRun): SolveLine | null {
  return run.queue.length ? run.lines[run.queue[0]] : null;
}

/** One word that is a whole answer. */
const WHOLE =
  /^(gern|gerne|natuerlich|klar|selbstverstaendlich|sicher|genau|bitte|danke|dafuer|dagegen|stimmt|unbedingt|glueckwunsch|doch)$/;
/** „Geh …“, „Nimm …“ to someone you say Sie to („Mach ich“ is no order). */
const DU_ORDER =
  /^(geh|komm|nimm|warte|lies|ruf|frag|schau|mach|hol|bring|trink|probier|stell|leg|haeng|sprich) (?!ich\b)/;

/** The wrong du / Sie, in words. */
function wrongYou(run: TalkRun, input: string, v: string): string | null {
  if (run.you === "Sie" && (DU_LINE.test(v) || DU_ORDER.test(v)))
    return "和不熟的大人说话用 Sie";
  if (run.you === "du" && /\b\w+en Sie\b|\bIhnen\b|^\s*Sie (sollten|müssen|müssten|können|könnten|dürfen)\b/.test(input))
    return "和熟人、同龄人、孩子说话用 du";
  return null;
}

export function judgeLine(
  run: TalkRun,
  line: SolveLine,
  input: string,
): TalkAnswer {
  const v = normalize(input);
  const seen = readings(v);
  const hit = (res?: RegExp[]) =>
    !!v && !!res?.some((re) => seen.some((x) => re.test(x)));
  const ok = hit(line.ok);
  const note = ok ? (slipZh(input) ?? wrongYou(run, input, v)) : null;
  const whole = line.best ? hit(line.best) : v.includes(" ") || WHOLE.test(v);
  return {
    ok,
    best: ok && whole && !note,
    plus: ok && !note && hit(line.plus),
    note,
    input,
    line,
  };
}

export function answerTalk(run: TalkRun, input: string): void {
  const i = run.queue.shift();
  if (i === undefined) return;
  const a = judgeLine(run, run.lines[i], input);
  run.log.push(a);
  if (a.ok) run.said[i] = a;
  else run.queue.push(i); // 语言错不罚: the line comes again
}

export function talkOver(run: TalkRun): boolean {
  return run.queue.length === 0;
}

export function talkTier(run: TalkRun): Tier {
  return run.lines.every((_, i) => run.said[i]?.best) ? "best" : "good";
}

/** How many lines used the grammar of the region. */
export function talkPlus(run: TalkRun): number {
  return Object.values(run.said).filter((a) => a.plus).length;
}

// ---- 办事: the form -----------------------------------------------------------------------------------

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const CHECK_ZH: Record<FieldCheck, string> = {
  name: "名字只写字母，首字母大写（比如 Wang）",
  date: "德国的日期写法：日.月.年，比如 05.03.2001",
  plz: "德国邮编是 5 位数字，比如 60311",
  street: "先写街名，再写门牌号：Lindenstraße 5",
  phone: "电话只写数字（可以带 + 和空格）",
  email: "邮箱要有 @ 和点，比如 lin@mail.de",
  nation: "国籍用形容词：chinesisch、deutsch、türkisch……",
  number: "这里只写数字",
  iban: "IBAN：DE 后面 20 位数字（空格可有可无）",
  text: "这一格不能空",
};

/** null = fine; otherwise a Chinese hint. */
export function checkField(f: FormField, raw: string): string | null {
  const v = raw.trim();
  if (!v) return "这一格还空着";
  let ok = true;
  switch (f.check) {
    case "name":
      ok = /^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß' -]{0,40}$/.test(v);
      break;
    case "date": {
      const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(v);
      ok =
        !!m &&
        +m[2] >= 1 &&
        +m[2] <= 12 &&
        +m[1] >= 1 &&
        +m[1] <= MONTH_DAYS[+m[2] - 1];
      break;
    }
    case "plz":
      ok = /^\d{5}$/.test(v);
      break;
    case "street":
      ok = /^[A-Za-zÄÖÜäöüß.\- ]{3,}\s\d{1,4}\s?[a-zA-Z]?$/.test(v);
      break;
    case "phone":
      ok = /^\+?[\d][\d /-]{4,}\d$/.test(v);
      break;
    case "email":
      ok = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v);
      break;
    case "nation":
      ok = /^[a-zäöü]+(isch|deutsch)$/i.test(v);
      break;
    case "number":
      ok = /^\d+([.,]\d{1,2})?$/.test(v);
      break;
    case "iban":
      ok = /^DE\d{20}$/i.test(v.replace(/\s+/g, ""));
      break;
    case "text":
      ok = true;
  }
  if (!ok) return CHECK_ZH[f.check];
  if (f.must && !f.must.test(normalize(v)))
    return f.mustZh ?? "和告示上写的对不上";
  return null;
}

// ---- 说服对象上地图 --------------------------------------------------------------------------------------

export function favorOf(s: GameState, id: string): "full" | "half" | undefined {
  return s.solve?.favor?.[id];
}

export function payCost(s: GameState): number {
  return Math.max(1, Math.round(hourGold(s) * SOLVE.payHours));
}

export function grantFavor(
  s: GameState,
  id: string,
  how: "full" | "half",
): void {
  const sv = solveSave(s);
  const f = (sv.favor ??= {});
  if (f[id] === "full") return;
  f[id] = how;
}

/** Shop price factor where you stand (the persuaded shop people of this region). */
export function shopFactor(s: GameState): number {
  let off = 0;
  for (const p of PERSUADE_SPOTS) {
    if (p.effect.kind !== "discount" || p.effect.region !== (s.region ?? 1))
      continue;
    const f = favorOf(s, p.id);
    if (f) off = Math.max(off, SOLVE.discount[f]);
  }
  return 1 - off;
}

export function soupFavor(s: GameState): "full" | "half" | undefined {
  const p = PERSUADE_SPOTS.find((x) => x.effect.kind === "soup");
  return p ? favorOf(s, p.id) : undefined;
}

export function soupReadyIn(s: GameState): number {
  const at = s.solve?.soupAt ?? 0;
  return Math.max(0, at + SOLVE.soupEvery - now(s));
}

export function takeSoup(s: GameState): number {
  const f = soupFavor(s);
  if (!f || soupReadyIn(s) > 0) return 0;
  const heal = Math.max(1, Math.round(maxHp(s) * SOLVE.soupHeal[f]));
  s.hp = Math.min(maxHp(s), s.hp + heal);
  solveSave(s).soupAt = now(s);
  return heal;
}

/** 小服务 (regions 4–20, 2026-12-09): the persuasion people of this scene who give one, once an hour, like the soup. */
export function servicesIn(
  s: GameState,
  scene: string,
): Array<{ spot: PersuadeSpot; how: "full" | "half"; readyIn: number }> {
  const out: Array<{ spot: PersuadeSpot; how: "full" | "half"; readyIn: number }> = [];
  for (const p of PERSUADE_SPOTS) {
    if (p.effect.kind !== "service" || p.scene !== scene) continue;
    const how = favorOf(s, p.id);
    if (how) out.push({ spot: p, how, readyIn: serviceReadyIn(s, p.id) });
  }
  return out;
}

export function serviceReadyIn(s: GameState, id: string): number {
  const at = s.solve?.svcAt?.[id] ?? 0;
  return Math.max(0, at + SOLVE.soupEvery - now(s));
}

/** Use a service: heals like the soup (50 % persuaded, 25 % paid). 0 = not won over yet, or not ready. */
export function takeService(s: GameState, id: string): number {
  const p = PERSUADE_SPOTS.find((x) => x.id === id);
  const how = p?.effect.kind === "service" ? favorOf(s, id) : undefined;
  if (!how || serviceReadyIn(s, id) > 0) return 0;
  const heal = Math.max(1, Math.round(maxHp(s) * SOLVE.soupHeal[how]));
  s.hp = Math.min(maxHp(s), s.hp + heal);
  (solveSave(s).svcAt ??= {})[id] = now(s);
  return heal;
}

/** Shortcuts leaving this scene: persuaded ones go both ways, paid ones only a → b. */
export function shortcutsFrom(
  s: GameState,
  scene: string,
): Array<{ to: string; via: string }> {
  const out: Array<{ to: string; via: string }> = [];
  for (const p of PERSUADE_SPOTS) {
    if (p.effect.kind !== "short") continue;
    const f = favorOf(s, p.id);
    if (!f) continue;
    if (p.effect.a === scene) out.push({ to: p.effect.b, via: p.id });
    else if (f === "full" && p.effect.b === scene)
      out.push({ to: p.effect.a, via: p.id });
  }
  return out.filter((x) => SCENE_BY_ID[x.to]);
}

export function effectZh(p: PersuadeSpot, how: "full" | "half"): string {
  const e = p.effect;
  if (e.kind === "discount")
    return `第 ${e.region} 区商店${how === "full" ? "九折" : "九五折"}（和「用德语说」的折扣叠加）`;
  if (e.kind === "soup")
    return `余烬营地伙房每小时一碗汤，回 ${Math.round(SOLVE.soupHeal[how] * 100)}% 生命`;
  if (e.kind === "service")
    return `${e.label}：在 ${SCENE_BY_ID[p.scene]?.zh ?? p.scene} 每小时一次，回 ${Math.round(SOLVE.soupHeal[how] * 100)}% 生命`;
  const a = SCENE_BY_ID[e.a]?.zh ?? e.a;
  const b = SCENE_BY_ID[e.b]?.zh ?? e.b;
  return how === "full"
    ? `近路：${a} ⇄ ${b}，来回直达`
    : `近路：${a} → ${b}（只能单程）`;
}

// ---- Rewards ------------------------------------------------------------------------------------------

export interface SolveReward {
  xp: number;
  gold: number;
  chest?: "iron";
  item?: "hint" | "tablet";
  gear?: "purple" | "green";
  levelUp: LevelUpResult;
}

function xpShare(s: GameState, share: number): number {
  return Math.max(1, Math.round(xpToNext(s.level) * share));
}

/** Pay a finished trouble / errand / clue and record it (`plus` = lines with the grammar of the region). Chest,
 *  consumable and gear are handed out by the caller. */
export function finishSolve(
  s: GameState,
  id: string,
  tier: Tier,
  plus = 0,
): SolveReward {
  const sv = solveSave(s);
  sv.done[id] = { t: now(s), tier };
  if (sv.go) delete sv.go[id];
  if (sv.fight) delete sv.fight[id];
  const kill = CONFIG.gold.perKill(s.level);
  if (id.startsWith(CLUE_PREFIX)) {
    const xp = xpShare(s, SOLVE.clueXp);
    const gold = tier === "best" ? 0 : SOLVE.goldKills.good * kill;
    s.gold += gold;
    return {
      xp,
      gold,
      ...(tier === "best" ? { chest: "iron" as const } : {}),
      levelUp: addXp(s, xp),
    };
  }
  if (ERRAND_BY_ID[id]) {
    const t = tier === "best" ? "best" : "good";
    const xp = xpShare(s, SOLVE.errandXp[t] + plus * SOLVE.plusXp);
    return {
      xp,
      gold: 0,
      gear: t === "best" ? "purple" : "green",
      levelUp: addXp(s, xp),
    };
  }
  const xp = xpShare(s, SOLVE.xp[tier] + plus * SOLVE.plusXp);
  if (tier === "best")
    return {
      xp,
      gold: 0,
      chest: "iron",
      item: Object.keys(sv.done).length % 2 ? "tablet" : "hint",
      levelUp: addXp(s, xp),
    };
  const gold = SOLVE.goldKills[tier] * kill;
  s.gold += gold;
  return { xp, gold, levelUp: addXp(s, xp) };
}

export const TIER_ZH: Record<Tier, string> = {
  best: "上",
  good: "中",
  low: "下",
};

/** For the J panel: this region's troubles, errands and clues with their state. */
export function regionSolveList(
  s: GameState,
  region: number,
): Array<{
  id: string;
  kind: "麻烦事" | "办事" | "线索";
  title: string;
  scene?: string;
  state: string;
}> {
  const out: Array<{
    id: string;
    kind: "麻烦事" | "办事" | "线索";
    title: string;
    scene?: string;
    state: string;
  }> = [];
  const state = (id: string, from: number) => {
    const d = s.solve?.done[id];
    if (d) return `✓ 完成（${TIER_ZH[d.tier]}档）`;
    if (s.solve?.go?.[id]) return "在找地方";
    if (s.solve?.fight?.[id] !== undefined)
      return `在打（${s.solve.fight[id]} / ${SOLVE.fightN}）`;
    return s.level >= from ? "等你去" : `${from} 级起`;
  };
  for (const t of TROUBLES.filter((x) => x.region === region))
    out.push({
      id: t.id,
      kind: "麻烦事",
      title: `${t.title} · ${t.who.split("（")[0]}`,
      scene: t.scene,
      state: state(t.id, t.from),
    });
  for (const e of ERRANDS.filter((x) => x.region === region))
    out.push({
      id: e.id,
      kind: "办事",
      title: e.title,
      scene: e.scene,
      state: state(e.id, e.from),
    });
  for (const n of NOTICES.filter(
    (x) => x.goal && SCENE_BY_ID[x.goal]?.region === region,
  )) {
    const id = CLUE_PREFIX + n.id;
    if (!s.solve?.done[id] && !s.solve?.go?.[id]) continue; // a clue shows once its letter was read
    out.push({ id, kind: "线索", title: n.title, state: state(id, 0) });
  }
  return out;
}

/** Field scenes of a region (where 「就是这儿」 can be pressed). */
export function isFieldScene(scene: string): boolean {
  return SCENES.some((x) => x.id === scene && x.type === "field");
}
