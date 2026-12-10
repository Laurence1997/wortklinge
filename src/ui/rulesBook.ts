// 规律书 (Lucas 2026-12-04, 方案 wortklinge-docs/规律书/方案-2026-12-04.md): the 规律 panel as one grammar book instead
// of three loose boards. Two parts (词法 / 句法), seven chapters, each entry easy → hard and tagged with its CEFR level
// and the game level from which battles ask it. Entries above the player's level are grey but always open (never a
// lock). Every entry follows one shape: 一句话 → tables and examples → 为什么 → 常见坑 → 例外 → related entries.
//
// Content comes from three places, merged by `entry()`:
//   · the old board pages (rulesBoard.ts GENDER_PAGES, rulesGrammar.ts GRAMMAR_PAGES), wrapped by id;
//   · the 规则怪谈 boards (core/gram/boards.ts), shown folded under the entry they belong to;
//   · src/data/rulesBookText.ts: 一句话 / 为什么 / 常见坑 for every entry, and the full items of the new entries
//     (written with Claude, checked twice, 2026-12-04).
import type { GramSys } from '../core/gram/task';
import { BOARDS } from '../core/gram/boards';
import { GRAM_LV } from '../core/gram/hook';
import { ASKED_ENTRIES } from '../core/gram/bookStat';
import { BOOK_TEXT } from '../data/rulesBookText';
import { BOOK_TEXT_B2, EXTRA_ITEMS } from '../data/rulesBookTextB2';
import { BOOK_TEXT_GAP, EXTRA_ITEMS_GAP, EXTRA_PIT } from '../data/rulesBookTextGap';
import { askLevel } from '../core/gram/trialReport';
import { GENDER_PAGES, type Item, type Page } from './rulesBoard';
import { GRAMMAR_PAGES } from './rulesGrammar';

export { CHAPTERS, ENTRY_DEFS, type Cefr, type Chapter, type EntryDef } from '../data/rulesBookDefs';
import { ENTRY_DEFS, type EntryDef } from '../data/rulesBookDefs';

export interface Entry extends EntryDef {
  title: string;
  intro?: string;
  one?: string;
  why?: string;
  pic?: string;
  pit?: string[];
  items: Item[];
}

// Built on first use: rulesBoard.ts (GENDER_PAGES) imports this module too, so nothing here may run at load time.
let OLD_PAGES: Record<string, Page> = {};

function build(d: EntryDef): Entry {
  const old = OLD_PAGES[d.id];
  const t = BOOK_TEXT[d.id] ?? BOOK_TEXT_B2[d.id] ?? BOOK_TEXT_GAP[d.id] ?? {};
  const items = [...(old?.items ?? []), ...(t.items ?? []), ...(EXTRA_ITEMS[d.id] ?? []), ...(EXTRA_ITEMS_GAP[d.id] ?? [])];
  const pit = t.pit || EXTRA_PIT[d.id] ? [...(t.pit ?? []), ...(EXTRA_PIT[d.id] ?? [])] : undefined;
  return { ...d, title: d.title ?? old?.title ?? d.tab, intro: t.intro ?? old?.intro, one: t.one, why: t.why, pic: t.pic, pit, items };
}

let CACHE: { list: Entry[]; byId: Map<string, Entry> } | null = null;

/** Every entry, in reading order. */
export function allEntries(): Entry[] {
  if (!CACHE) {
    OLD_PAGES = Object.fromEntries([...GENDER_PAGES, ...GRAMMAR_PAGES].map((p) => [p.id, p]));
    const list = ENTRY_DEFS.map(build);
    CACHE = { list, byId: new Map(list.map((e) => [e.id, e])) };
  }
  return CACHE.list;
}

export function entryById(id: string | undefined): Entry | undefined {
  allEntries();
  return id ? CACHE!.byId.get(id) : undefined;
}

export { entryForSys, isLit } from '../core/gram/bookStat';

/** The 规则怪谈 boards of an entry, as text, with the level battles start asking each. */
export function boardsOf(e: EntryDef): { sys: GramSys; title: string; lines: string[]; lv?: number }[] {
  return (e.boards ?? []).flatMap((sys) => {
    const b = BOARDS[sys];
    return b ? [{ sys, title: b.title.replace(/^规则怪谈 · /, ''), lines: b.lines, lv: GRAM_LV[sys] }] : [];
  });
}

/** The level tag under an entry's title (1.0.78: only entries battles ask say 「战斗里会考」). */
export function lvLabel(e: EntryDef): string {
  if (!ASKED_ENTRIES.has(e.id)) return e.lv <= 1 ? '一开始就用 · 只在书里讲' : `${e.lv} 级起点亮 · 只在书里讲，战斗不单独出题`;
  // 语法补全: an entry lit before battles ask it (gerade: lit at 6, asked from 22) says both.
  const ask = askLevel(e);
  if (ask > Math.max(e.lv, 1)) return `${e.lv <= 1 ? '一开始就用' : `${e.lv} 级起点亮`} · ${ask} 级起战斗里会考`;
  return e.lv <= 1 ? '一开始就用' : `${e.lv} 级起战斗里会考`;
}

/** All the words of an entry, lower-cased (搜索). */
export function entryText(e: Entry): string {
  return [e.title, e.tab, e.intro, e.one, e.why, e.pic, ...(e.pit ?? []), ...e.items.flatMap((it) => [it.head, it.body, it.mean, it.exc, ...(it.ex ?? [])])].filter(Boolean).join(' ').toLowerCase();
}

/** 答错跳转 for a wrong article stance: the page of the gender rule this noun falls under (复合词 → 复合词), else 名词有三种性. */
export function entryForGenderRule(ruleId: string | undefined): string {
  if (ruleId === 'compound') return 'g6';
  if (ruleId) for (const e of allEntries()) if (e.items.some((it) => it.rule === ruleId)) return e.id;
  return 'g0';
}
