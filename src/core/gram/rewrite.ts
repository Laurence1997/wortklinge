// 改写题 (Lucas 2026-12-10 选 14, 游戏设计「语法掌握度到处算，加产出练习」): a sentence and what to change; the player
// types the whole new sentence, graded by rule (no AI). Seven kinds, each on one 语法书 entry: 时间词放句首 13 (v2),
// 加情态动词 17 (modal), 改成完成时 32 (perfekt), weil 连句 36 (subClause), 被动 82 (passive), 关系从句 86 (relative),
// 名词式 141 (nominal).
//   · 改写怪: from 13 a met word monster sometimes comes as one (b2mons.ts rollB2Mon: RW_CFG.lowChance below 121, then
//     the B2 roll); every other attack question is its rewrite, always of a sentence with its own word (ownRewrite.ts,
//     Lucas 2026-12-25). Which kind: a kind opened in the last 10 levels and not met yet first (so each new kind
//     introduces itself), else the open kinds, entries not mastered weighted ×3.
//   · 篝火 语法补考: the last question of a round, when a kind has not come for a while (campCheck.ts).
//   · 语法书「练 5 道」: the last task of these seven entries is a rewrite (bookPractice.ts).

import type { Rng } from '../rng';
import type { GameState } from '../state';
import { ENTRY_DEFS } from '../../data/rulesBookDefs';
import { REWRITES, RW_BANKS, RW_NOMINAL, type Nominal, type RwItem, type RwKind } from '../../data/grammar/rewrites';
import { bookState } from './bookStat';
import { ways, withPhrase } from '../clauses';
import type { GramTask } from './task';

export type { RwKind } from '../../data/grammar/rewrites';

export const RW_KINDS: RwKind[] = ['front', 'modal', 'perfekt', 'weil', 'passive', 'relative', 'nominal'];

export const RW_CFG = {
  /** The first kind opens here (= RW_BANKS.front.lv). */
  from: RW_BANKS.front.lv,
  /** Below 121 (no other B2 kind open): chance that a met word monster whose word has such a sentence comes as a 改写怪.
   *  About four words in ten have one, so it is about one monster in twenty, as before 1.0.120. */
  lowChance: 0.12,
  /** A kind opened within this many levels and not met yet is asked first. */
  freshWithin: 10,
  /** Weight of a kind whose entry is not mastered (mastered = 1). */
  unmasteredWeight: 3,
};

export function rwLevel(k: RwKind): number {
  return k === 'nominal' ? RW_NOMINAL.lv : RW_BANKS[k].lv;
}

export function rwEntry(k: RwKind): string {
  return k === 'nominal' ? RW_NOMINAL.entry : RW_BANKS[k].entry;
}

export function rwZh(k: RwKind): string {
  return k === 'nominal' ? RW_NOMINAL.zh : RW_BANKS[k].zh;
}

export function openRwKinds(level: number): RwKind[] {
  return RW_KINDS.filter((k) => level >= rwLevel(k));
}

/** 语法书 entry → its rewrite kind (练 5 道 ends with one). */
export const RW_OF_ENTRY: Readonly<Record<string, RwKind>> = Object.fromEntries(RW_KINDS.map((k) => [rwEntry(k), k]));

export const rwKindOf = (t: GramTask): RwKind => RW_OF_ENTRY[t.entry!];

/** A rewrite was answered, wherever: 篝火 语法补考 asks for the kind that has not come for longest. */
export function noteRewrite(s: GameState, t: GramTask): void {
  if (t.sys !== 'rewrite') return;
  s.gram ??= {};
  s.gram.rw = { ...s.gram.rw, [rwKindOf(t)]: s.gram.seq ?? 0 };
}

const metKinds = (s: GameState): string[] => String(s.flags.rwMet ?? '').split(',').filter(Boolean);

/** The kinds a word has sentences for (ownRewrite.ts). */
type Has = { has(k: RwKind): boolean };

/** Kinds opened in the last freshWithin levels that no 改写怪 has asked yet (oldest first). */
export function freshRwKinds(s: GameState, own: Has): RwKind[] {
  const met = metKinds(s);
  return openRwKinds(s.level).filter((k) => own.has(k) && !met.includes(k) && rwLevel(k) > s.level - RW_CFG.freshWithin);
}

/** Which kind a 改写怪 asks (null when its word has none open). Remembers the kind as met (flags.rwMet, optional). */
export function pickRwKind(s: GameState, rng: Rng, own: Has): RwKind | null {
  const open = openRwKinds(s.level).filter((k) => own.has(k));
  if (!open.length) return null;
  let k = freshRwKinds(s, own)[0];
  if (!k) {
    const weights = open.map((x) => {
      const e = ENTRY_DEFS.find((d) => d.id === rwEntry(x));
      return e && bookState(e, s) === 'master' ? 1 : RW_CFG.unmasteredWeight;
    });
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    k = open[open.length - 1];
    for (let i = 0; i < open.length; i++) {
      r -= weights[i];
      if (r < 0) {
        k = open[i];
        break;
      }
    }
  }
  const met = metKinds(s);
  if (!met.includes(k)) s.flags.rwMet = [...met, k].join(',');
  return k;
}

/** One item as a task. `battle`: worded for the 改写怪 (else for 练 5 道 and the bonfire). */
export function rwItemTask(k: Exclude<RwKind, 'nominal'>, it: RwItem, battle = true): GramTask {
  const b = RW_BANKS[k];
  // 1.0.115: every other order that is right counts too (Weil es regnet, nehmen wir ein Taxi. · Morgen musst du kommen.);
  // 「把 heute 放到句首」 keeps its first word, a relative clause its place.
  const alts = [...new Set([...(it.alts ?? []), ...[it.ans, ...(it.alts ?? [])].flatMap((x) => ways(x, k !== 'front' && k !== 'relative'))])].filter((x) => x !== it.ans);
  return {
    sys: 'rewrite',
    prompt: `${battle ? '改写怪' : '改写'}：${b.task.replace('{add}', it.add ?? '')} · ${it.zh}`,
    focus: `„${it.src}“`,
    answer: it.ans,
    ...(alts.length ? { alts } : {}),
    tier: 2,
    rule: b.rule,
    order: b.order,
    full: it.ans,
    zh: it.zh,
    special: true,
    entry: b.entry,
  };
}

/** 名词式: the phrase in the right case, in front (the verb right behind it) or inside the main clause. */
export function nominalItemTask(r: Nominal, battle = true): GramTask {
  return {
    sys: 'rewrite',
    prompt: `${battle ? '改写怪：把它的话' : '改写：把这句'}改成书面名词式（从句 → 介词 + 名词） · ${r.zh}`,
    focus: `„${r.a2}“`,
    answer: r.b2,
    alts: r.ok.flatMap((x) => withPhrase(x, r.main)).filter((x) => x !== r.b2),
    order: '介词短语放句首时，变位动词紧跟在它后面。',
    tier: 2,
    rule: '书面语常把从句变成介词 + 名词：weil → wegen + 属格，obwohl → trotz，nachdem → nach，bevor → vor，während → während + 属格，wenn → bei，seit → seit。动词变名词：ankommen → die Ankunft，benutzen → die Benutzung。',
    full: r.b2,
    zh: r.zh,
    special: true,
    entry: RW_NOMINAL.entry,
  };
}

/** A random 名词式. */
export function nominalTask(rng: Rng, battle = true): GramTask {
  return nominalItemTask(REWRITES[Math.floor(rng() * REWRITES.length)], battle);
}

/** A task of this kind (a random item). */
export function rwTask(k: RwKind, rng: Rng, battle = true): GramTask {
  if (k === 'nominal') return nominalTask(rng, battle);
  const items = RW_BANKS[k].items;
  return rwItemTask(k, items[Math.floor(rng() * items.length)], battle);
}

/** The 改写怪's line when it shows up (what this one wants). */
export function rwMonLine(k: RwKind): string {
  if (k === 'nominal') return '改写怪：它说的是 A2 的大白话。改成书面的名词式（weil es regnet → wegen des Regens）才伤得了它。';
  return `改写怪：它的话要「${rwZh(k)}」。按要求把整句改写打出来才伤得了它。`;
}
