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

/** 语法树 (考纲对照, Lucas 2026-12-10「随时可以查询不熟悉的语法」): the names people search by — Chinese, German, the
 *  textbook's Latin — all find the same pages. A query that hits one name searches all of its group. */
const SYNONYMS: string[][] = [
  ['第三格', '三格', '与格', 'dativ', 'dat'],
  ['第四格', '四格', '宾格', 'akkusativ', 'akk'],
  ['第二格', '二格', '属格', 'genitiv', 'gen'],
  ['第一格', '一格', '主格', 'nominativ', 'nom'],
  ['虚拟式', '虚拟', 'konjunktiv', 'konj'],
  ['第二虚拟式', 'konjunktiv ii', 'konjunktiv 2', 'k2', 'würde', 'hätte'],
  ['第一虚拟式', 'konjunktiv i', 'konjunktiv 1', 'k1', '间接引语'],
  ['被动', '被动态', 'passiv', 'werden + 分词'],
  ['完成时', '现在完成时', 'perfekt'],
  ['过去式', '过去时', 'präteritum', 'praeteritum', 'imperfekt'],
  ['过去完成时', 'plusquamperfekt'],
  ['将来时', 'futur', 'werden + 原形'],
  ['从句', '副句', 'nebensatz'],
  ['关系从句', '关系代词', 'relativsatz', 'relativpronomen'],
  ['命令式', '祈使句', 'imperativ'],
  ['可分动词', '可分', 'trennbar', 'trennbare verben'],
  ['反身动词', '反身', 'reflexiv', 'sich'],
  ['比较级', '最高级', '比较', 'komparativ', 'superlativ'],
  ['冠词', 'artikel', 'der die das'],
  ['介词', 'präposition', 'praeposition'],
  ['语序', '词序', 'wortstellung', '动词第二位', 'v2'],
  ['情态动词', '情态', 'modalverb', 'modalverben'],
  ['形容词词尾', '形容词变格', 'adjektivdeklination', 'adjektivendung'],
  ['人称代词', '代词', 'personalpronomen', 'pronomen'],
  ['物主冠词', '物主代词', 'possessivartikel', 'mein dein'],
  ['否定', 'nicht', 'kein', 'negation'],
  ['连词', 'konjunktion', 'konnektor'],
  ['不定式', '原形', 'infinitiv', 'zu + 原形'],
  ['分词', '第二分词', 'partizip'],
  ['性', '阴阳中', 'genus', '名词的性'],
  ['复数', 'plural'],
  ['疑问句', '疑问词', 'w-frage', 'fragewort'],
  ['数字', '钟点', '几点', 'uhrzeit', 'zahlen'],
  ['日期', '序数词', 'datum', 'ordinalzahl'],
  ['指示代词', 'demonstrativ', 'den nehme ich'],
];

/** Search the book: every group a query word belongs to counts; title / tab hits come first. */
export function searchEntries(query: string, entries: Entry[] = allEntries()): Entry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = new Set([q]);
  for (const g of SYNONYMS) if (g.some((x) => x === q || (q.length >= 2 && x.startsWith(q)))) g.forEach((x) => terms.add(x));
  const scored: Array<[Entry, number]> = [];
  for (const e of entries) {
    const head = `${e.title} ${e.tab}`.toLowerCase();
    const body = entryText(e);
    let score = 0;
    for (const t of terms) {
      if (head.includes(t)) score = Math.max(score, t === q ? 4 : 3);
      else if (body.includes(t)) score = Math.max(score, t === q ? 2 : 1);
    }
    if (score) scored.push([e, score]);
  }
  return scored.sort((a, b) => b[1] - a[1]).map(([e]) => e);
}

/** 答错跳转 for a wrong article stance: the page of the gender rule this noun falls under (复合词 → 复合词), else 名词有三种性. */
export function entryForGenderRule(ruleId: string | undefined): string {
  if (ruleId === 'compound') return 'g6';
  if (ruleId) for (const e of allEntries()) if (e.items.some((it) => it.rule === ruleId)) return e.id;
  return 'g0';
}
