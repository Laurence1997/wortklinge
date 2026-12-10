// 规律书 2.0 (Lucas 2026-12-09 选 1–5, 游戏设计「规律书 2.0」): the book follows the player. Every answer that belongs
// to an entry is counted on that entry (s.gram.book), the last few wrong entries are kept (s.gram.wrongs) and the
// entries the player has opened are remembered (s.gram.read). From these the book shows 「我的语法」 (最近答错 / 弱项 /
// 新点亮) and three states per entry instead of 「点亮」: 还没考 ○ / 在练 ◐ / 掌握 ●. All fields optional: old saves
// read as「nothing yet」.
//
// Which answers count (an entry with a generator is one that battles can ask):
//   · grammar questions whose system has a 规则怪谈 board → the entry that board belongs to (rulesBookDefs boards);
//   · 结构魔 (struct) → 从句; 复数题 → 复数; 变位题 → 现在时变位; 完成时怪 haben/sein 相 → 完成时.
// A wrong article stance only jumps to the gender page (from Lv7 a wrong stance can be a wrong case, so it is not
// counted).

import { ENTRY_DEFS, type EntryDef } from '../../data/rulesBookDefs';
import type { GameState } from '../state';
import type { GramSys } from './task';
import type { TrialSave } from './trialReport';
import type { Stage } from '../stages';

export const BOOK_CFG = {
  /** 掌握: at least this many answers on the entry… */
  masterN: 6,
  /** …and smoothed accuracy (right + 1) / (asked + 2) at least this. */
  masterAcc: 0.85,
  /** 弱项: at least this many answers and plain accuracy below weakAcc. */
  weakMinN: 5,
  weakAcc: 0.85,
  /** 最近答错: how many entries are kept. */
  wrongsMax: 6,
  /** 「我的语法」: entries per group. */
  homeN: 3,
};

/** [right, asked]. */
export type BookStat = [number, number];

export interface BookSave {
  /** Entry id → right / asked. */
  book?: Record<string, BookStat>;
  /** Entries answered wrong lately, newest first (no repeats). */
  wrongs?: string[];
  /** Entries the player has opened in the book. */
  read?: string[];
  /** 突破试炼 (语法补全 A): the last try per band, with the entries to go back to. */
  trial?: Partial<Record<Stage, TrialSave>>;
  /** 一段全掌握 (Lucas 2026-12-10 选 13): bands whose title and book colour were earned (kept for good). */
  bands?: Stage[];
}

/** Question kinds that are not grammar systems but belong to an entry. */
export type BookKind = 'plural' | 'conj' | 'perfekt';
const KIND_ENTRY: Record<BookKind, string> = { plural: 'plural', conj: 'present', perfekt: 'perfekt' };

/** Grammar systems with no board of their own that still belong to an entry. */
const EXTRA_SYS: Partial<Record<GramSys, string>> = { struct: 'subClause' };

/** The entry that explains this grammar system, if any (答错跳转 and counting). */
export function entryForSys(sys: GramSys | undefined): string | null {
  if (!sys) return null;
  return ENTRY_DEFS.find((e) => e.boards?.includes(sys))?.id ?? EXTRA_SYS[sys] ?? null;
}

export function entryForKind(kind: BookKind): string {
  return KIND_ENTRY[kind];
}

/** Entries battles can ask (they get 在练 / 掌握 and 「练 5 道」). */
export const ASKED_ENTRIES: ReadonlySet<string> = new Set([
  ...ENTRY_DEFS.filter((e) => e.boards?.length).map((e) => e.id),
  ...Object.values(KIND_ENTRY),
  ...(Object.values(EXTRA_SYS) as string[]),
]);

/** Count one answer on an entry. */
export function noteBook(s: GameState, id: string | null, ok: boolean): void {
  if (!id) return;
  s.gram ??= {};
  const g = s.gram;
  g.book ??= {};
  const [r, n] = g.book[id] ?? [0, 0];
  g.book[id] = [r + (ok ? 1 : 0), n + 1];
  if (!ok) g.wrongs = [id, ...(g.wrongs ?? []).filter((x) => x !== id)].slice(0, BOOK_CFG.wrongsMax);
}

export function markRead(s: GameState, id: string): void {
  s.gram ??= {};
  const read = (s.gram.read ??= []);
  if (!read.includes(id)) read.push(id);
}

export type BookState = 'todo' | 'practice' | 'master';

/** Lit = battles already ask it at this level, or one of its boards has been shown. */
export function isLit(e: EntryDef, level: number, seen: readonly string[]): boolean {
  return level >= e.lv || !!e.boards?.some((b) => seen.includes(b));
}

export function bookState(e: EntryDef, s: Pick<GameState, 'level' | 'gram'>): BookState {
  const st = s.gram?.book?.[e.id];
  if (ASKED_ENTRIES.has(e.id) && st && st[1] >= BOOK_CFG.masterN && (st[0] + 1) / (st[1] + 2) >= BOOK_CFG.masterAcc) return 'master';
  return isLit(e, s.level, s.gram?.boards ?? []) ? 'practice' : 'todo';
}

export const STATE_MARK: Record<BookState, string> = { todo: '○', practice: '◐', master: '●' };
export const STATE_ZH: Record<BookState, string> = { todo: '还没考', practice: '在练', master: '掌握' };

export function bookCounts(s: Pick<GameState, 'level' | 'gram'>): Record<BookState, number> {
  const c: Record<BookState, number> = { todo: 0, practice: 0, master: 0 };
  for (const e of ENTRY_DEFS) c[bookState(e, s)] += 1;
  return c;
}

export interface WeakEntry {
  id: string;
  right: number;
  asked: number;
}

/** The weakest entries: answered at least weakMinN times, accuracy below weakAcc, worst first. */
export function weakEntries(s: Pick<GameState, 'gram'>, max = BOOK_CFG.homeN): WeakEntry[] {
  return Object.entries(s.gram?.book ?? {})
    .filter(([id, st]) => ENTRY_DEFS.some((e) => e.id === id) && st[1] >= BOOK_CFG.weakMinN && st[0] / st[1] < BOOK_CFG.weakAcc)
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1] || b[1][1] - a[1][1])
    .slice(0, max)
    .map(([id, st]) => ({ id, right: st[0], asked: st[1] }));
}

export function recentWrongs(s: Pick<GameState, 'gram'>, max = BOOK_CFG.homeN): string[] {
  return (s.gram?.wrongs ?? []).filter((id) => ENTRY_DEFS.some((e) => e.id === id)).slice(0, max);
}

/** Lit entries the player hasn't opened yet, most recently lit first (entries lit from the start come last). */
export function unreadLit(s: Pick<GameState, 'level' | 'gram'>): EntryDef[] {
  const read = new Set(s.gram?.read ?? []);
  return ENTRY_DEFS.filter((e) => !read.has(e.id) && isLit(e, s.level, s.gram?.boards ?? [])).sort((a, b) => b.lv - a.lv);
}

/** Entries that light at exactly this level (升级提示「语法书新点亮」). */
export function litAtLevel(level: number): EntryDef[] {
  return ENTRY_DEFS.filter((e) => e.lv === level && level > 1);
}

export interface HomeGroup {
  head: string;
  /** One line under the head. */
  sub: string;
  rows: Array<{ id: string; note: string }>;
}

/** 「我的语法」: 最近答错 / 弱项 / 新点亮还没看过, each at most homeN entries; empty groups are left out. */
export function homeGroups(s: Pick<GameState, 'level' | 'gram'>): HomeGroup[] {
  const out: HomeGroup[] = [];
  const book = s.gram?.book ?? {};
  const acc = (id: string) => {
    const st = book[id];
    return st ? `对 ${st[0]} / ${st[1]}` : '';
  };
  const wrongs = recentWrongs(s);
  if (wrongs.length) out.push({ head: '最近答错', sub: '战斗、练习或 AI 批改里刚错过的语法，最新的在前。', rows: wrongs.map((id) => ({ id, note: acc(id) })) });
  const weak = weakEntries(s);
  if (weak.length)
    out.push({
      head: '弱项',
      sub: `至少做过 ${BOOK_CFG.weakMinN} 道、正确率不到 ${Math.round(BOOK_CFG.weakAcc * 100)}% 的，最差的在前。战斗里会多出这几种。`,
      rows: weak.map((w) => ({ id: w.id, note: `对 ${w.right} / ${w.asked}（${Math.round((100 * w.right) / w.asked)}%）` })),
    });
  const fresh = unreadLit(s).slice(0, BOOK_CFG.homeN);
  if (fresh.length) out.push({ head: '新点亮，还没看过', sub: '到了等级、战斗里开始考的条目。点开看过就不再列在这里。', rows: fresh.map((e) => ({ id: e.id, note: e.lv <= 1 ? '一开始就用' : `${e.lv} 级起考` })) });
  return out;
}
