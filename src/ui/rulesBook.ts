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
import { BOOK_TEXT } from '../data/rulesBookText';
import { GENDER_PAGES, type Item, type Page } from './rulesBoard';
import { GRAMMAR_PAGES } from './rulesGrammar';

export type Cefr = 'A1' | 'A2' | 'B1' | 'B2';

export interface Chapter {
  n: number;
  part: '词法' | '句法';
  title: string;
  /** One line under the chapter title: where it sits in the whole of German. */
  sub: string;
}

export const CHAPTERS: Chapter[] = [
  { n: 1, part: '词法', title: '名词、冠词和形容词', sub: '名词有性和数，冠词和形容词跟着它变。' },
  { n: 2, part: '词法', title: '代词', sub: '代替名词的小词，也跟着格变。' },
  { n: 3, part: '词法', title: '动词', sub: '变位、时态、语态和虚拟式：德语句子的发动机。' },
  { n: 4, part: '词法', title: '构词', sub: '前缀、后缀和复合词：看懂一个词怎么拼出来。' },
  { n: 5, part: '句法', title: '格由谁决定', sub: '同一个名词用哪一格，看它在句子里给谁当什么。' },
  { n: 6, part: '句法', title: '介词', sub: '介词定格，也定意思。' },
  { n: 7, part: '句法', title: '语序和从句', sub: '动词放哪里，是德语句子最硬的规矩。' },
];

export interface EntryDef {
  id: string;
  ch: number;
  /** Short label in the table of contents. */
  tab: string;
  /** Page title; old pages keep their own. */
  title?: string;
  cefr: Cefr;
  /** From this level the entry is 「点亮」 (battles ask it). Below it the entry is grey, still open. */
  lv: number;
  /** 规则怪谈 boards that belong here: shown folded, lit when seen, and a wrong answer of that kind jumps here. */
  boards?: GramSys[];
  /** Related entries (ids). */
  see?: string[];
}

/** The book, in reading order. Old page ids (g*, c*, p*) are kept so old links still land. */
export const ENTRY_DEFS: EntryDef[] = [
  // 一 名词、冠词和形容词
  { id: 'g0', ch: 1, tab: '名词有三种性', cefr: 'A1', lv: 1, see: ['g1', 'g6', 'plural'] },
  { id: 'articleUse', ch: 1, tab: 'der、ein 还是不用', title: '什么时候用 der，什么时候用 ein，什么时候不用冠词', cefr: 'A1', lv: 1, see: ['g0', 'kein', 'c1'] },
  { id: 'g6', ch: 1, tab: '复合词', cefr: 'A1', lv: 1, see: ['g0'] },
  { id: 'g1', ch: 1, tab: '一定是 die 的词尾', cefr: 'A1', lv: 1, boards: ['artSuffix'], see: ['g2', 'suffix'] },
  { id: 'g2', ch: 1, tab: '多半是 die 的词尾', cefr: 'A1', lv: 1, see: ['g1'] },
  { id: 'g3', ch: 1, tab: 'das 的词尾', cefr: 'A1', lv: 1, see: ['g4'] },
  { id: 'g4', ch: 1, tab: 'der 的词尾', cefr: 'A2', lv: 1, see: ['g3'] },
  { id: 'g5', ch: 1, tab: '按意思分', cefr: 'A1', lv: 1 },
  { id: 'plural', ch: 1, tab: '复数怎么变', title: '复数：五种词尾，冠词一律 die', cefr: 'A1', lv: 11, see: ['g0', 'c1'] },
  { id: 'c1', ch: 1, tab: '冠词变格表', cefr: 'A1', lv: 7, see: ['c0', 'kein', 'mein', 'adj'] },
  { id: 'kein', ch: 1, tab: 'kein：没有', title: 'kein：名词的否定', cefr: 'A1', lv: 5, boards: ['kein'], see: ['nicht', 'c1'] },
  { id: 'mein', ch: 1, tab: 'mein、dein：物主冠词', title: '物主冠词：mein、dein、sein、ihr', cefr: 'A1', lv: 6, boards: ['mein'], see: ['c1'] },
  { id: 'numbers', ch: 1, tab: '数字和钟点', title: '数字和钟点：个位在前，halb acht 是七点半', cefr: 'A1', lv: 10, see: ['ordinal', 'p4'] },
  { id: 'ordinal', ch: 1, tab: '数字、日期和年龄', title: '序数词、日期和年龄', cefr: 'A1', lv: 10, see: ['p4'] },
  { id: 'dieser', ch: 1, tab: 'dieser、welcher、jeder', title: 'dieser、welcher、jeder：跟 der 一样变', cefr: 'A2', lv: 31, boards: ['dieser'], see: ['c1', 'adj'] },
  { id: 'adj', ch: 1, tab: '形容词词尾', title: '形容词词尾：冠词露了，形容词就省事', cefr: 'A2', lv: 41, boards: ['adj'], see: ['c1', 'dieser'] },
  { id: 'compare', ch: 1, tab: '比较级和最高级', title: '比较级和最高级', cefr: 'A2', lv: 41, boards: ['compare'] },
  { id: 'g7', ch: 1, tab: '冠词不同意思不同', cefr: 'B1', lv: 81 },
  { id: 'partAdj', ch: 1, tab: '分词当形容词', title: '分词当形容词：die schlafende Stadt', cefr: 'B1', lv: 81, see: ['adj', 'perfekt', 'longAttr'] },
  { id: 'nomAdj', ch: 1, tab: '形容词变名词', title: '形容词变名词：der Deutsche、etwas Gutes', cefr: 'B1', lv: 101, boards: ['nomAdj'], see: ['adj'] },
  { id: 'nDecl', ch: 1, tab: 'n 变化名词', title: 'n 变化名词：den Kunden、dem Herrn', cefr: 'B1', lv: 101, boards: ['nDecl'], see: ['c1'] },

  // 二 代词
  { id: 'c2', ch: 2, tab: '人称代词表', cefr: 'A1', lv: 7, see: ['c3', 'mirror'] },
  { id: 'einer', ch: 2, tab: 'einer、eins、meins', title: 'einer、eins、meins：名词省掉以后', cefr: 'A2', lv: 31, see: ['c2', 'mein', 'kein'] },
  { id: 'man', ch: 2, tab: 'man、jemand、es gibt', title: 'man、jemand、niemand 和 es gibt', cefr: 'A1', lv: 5, boards: ['man'], see: ['esPlace'] },
  { id: 'mirror', ch: 2, tab: '反身代词', title: '反身代词：mich、dich、sich', cefr: 'A2', lv: 35, boards: ['mirror'], see: ['c2'] },
  { id: 'daWo', ch: 2, tab: 'darauf、worauf', title: 'da- 和 wo- 加介词：darauf、worauf', cefr: 'A2', lv: 41, boards: ['daWo'], see: ['p5'] },
  { id: 'relative', ch: 2, tab: '关系代词', title: '关系代词和关系从句', cefr: 'B1', lv: 63, boards: ['relative'], see: ['subClause', 'c1'] },
  { id: 'esPlace', ch: 2, tab: 'es 占位', title: 'es 占位：Es freut mich, dass …', cefr: 'B1', lv: 81, see: ['man', 'subClause'] },

  // 三 动词
  { id: 'present', ch: 3, tab: '现在时变位、sein、haben', title: '现在时变位，和 sein、haben', cefr: 'A1', lv: 1, see: ['ablaut', 'v2'] },
  { id: 'wissen', ch: 3, tab: 'wissen 还是 kennen', title: 'wissen 还是 kennen：知道一件事，认识一个人', cefr: 'A1', lv: 1, boards: ['wissen'], see: ['present', 'subClause'] },
  { id: 'ablaut', ch: 3, tab: '强变化动词换元音', title: '强变化动词：du 和 er 换元音', cefr: 'A1', lv: 24, boards: ['ablaut'], see: ['present'] },
  { id: 'modal', ch: 3, tab: '情态动词', title: '情态动词：muss、kann、möchte', cefr: 'A1', lv: 8, boards: ['modal'], see: ['klammer'] },
  { id: 'sep', ch: 3, tab: '可分动词', title: '可分动词：前缀跑到句尾', cefr: 'A1', lv: 12, boards: ['sep'], see: ['g8', 'klammer'] },
  { id: 'imp', ch: 3, tab: '命令式', title: '命令式：请人做事', cefr: 'A1', lv: 14, boards: ['imp'] },
  { id: 'perfekt', ch: 3, tab: '完成时', title: '完成时：haben / sein + 过去分词', cefr: 'A1', lv: 21, see: ['ablaut', 'klammer', 'g8'] },
  { id: 'praetSein', ch: 3, tab: 'war、hatte', title: '说过去：war 和 hatte', cefr: 'A2', lv: 21, boards: ['praetSein'], see: ['perfekt'] },
  { id: 'praetModal', ch: 3, tab: 'konnte、musste', title: '情态动词过去式：konnte、musste', cefr: 'A2', lv: 33, boards: ['praetModal'] },
  { id: 'k2', ch: 3, tab: '第二虚拟式', title: '第二虚拟式：hätte、wäre、würde', cefr: 'B1', lv: 55, boards: ['k2'] },
  { id: 'future', ch: 3, tab: '将来时', title: '将来时 werden：以后和猜测', cefr: 'B1', lv: 61, boards: ['future'], see: ['futur2'] },
  { id: 'passive', ch: 3, tab: '被动', title: '被动：werden + 过去分词', cefr: 'B1', lv: 65, boards: ['passive', 'passPast'], see: ['passAlt', 'modalCombo'] },
  { id: 'zuInf', ch: 3, tab: 'zu + 原形', title: 'zu + 原形、um … zu', cefr: 'B1', lv: 67, boards: ['zuInf'] },
  { id: 'plq', ch: 3, tab: '过去完成时', title: '过去完成时：过去的过去', cefr: 'B1', lv: 71, boards: ['plq'], see: ['nachdem'] },
  { id: 'lassen', ch: 3, tab: 'lassen', title: 'lassen：让别人做', cefr: 'B1', lv: 75, boards: ['lassen'] },
  { id: 'praet', ch: 3, tab: '过去式（所有动词）', title: '书面的过去式', cefr: 'B1', lv: 81, boards: ['praet'], see: ['praetSein'] },
  { id: 'modalCombo', ch: 3, tab: '情态动词叠用', title: '情态动词和完成时、被动叠用', cefr: 'B1', lv: 81, see: ['modal', 'perfekt', 'passive'] },
  { id: 'k1', ch: 3, tab: '第一虚拟式', title: '第一虚拟式：转述别人的话', cefr: 'B2', lv: 121, boards: ['k1'] },
  { id: 'modalSubj', ch: 3, tab: '情态动词表推测', title: '情态动词表推测：Er muss krank sein', cefr: 'B2', lv: 121, see: ['modal', 'futur2'] },
  { id: 'fvg', ch: 3, tab: '功能动词结构', title: '功能动词结构：名词定动词', cefr: 'B2', lv: 125, boards: ['fvg'] },
  { id: 'passAlt', ch: 3, tab: '不用 werden 的被动', title: '不用 werden 的被动', cefr: 'B2', lv: 131, boards: ['passAlt'], see: ['passive'] },
  { id: 'futur2', ch: 3, tab: '将来完成时', title: '将来完成时：猜已经发生的事', cefr: 'B2', lv: 141, see: ['future', 'modalSubj'] },
  { id: 'k2Past', ch: 3, tab: '虚拟式过去时', title: '第二虚拟式过去时：本来会……', cefr: 'B2', lv: 161, boards: ['k2Past'], see: ['k2'] },

  // 四 构词
  { id: 'g8', ch: 4, tab: '前缀', cefr: 'A2', lv: 12, see: ['sep', 'hinHer'] },
  { id: 'hinHer', ch: 4, tab: 'hin 和 her', title: 'hin 和 her：离开还是过来', cefr: 'B1', lv: 141, boards: ['hinHer'] },
  { id: 'suffix', ch: 4, tab: '后缀的意思', title: '后缀：看词尾猜意思', cefr: 'A2', lv: 1, see: ['g1', 'g3', 'g4'] },
  { id: 'wordfam', ch: 4, tab: '词族', title: '词族：一个词根长出一家', cefr: 'A2', lv: 37, boards: ['wordfam'], see: ['g8', 'suffix'] },

  // 五 格由谁决定
  { id: 'c0', ch: 5, tab: '四个格', cefr: 'A1', lv: 7, see: ['c1', 'c2', 'c3', 'c4', 'p1', 'p2', 'p3'] },
  { id: 'c3', ch: 5, tab: '要第三格的动词', cefr: 'A1', lv: 15, boards: ['datPron'], see: ['c2'] },
  { id: 'c4', ch: 5, tab: '给谁什么', cefr: 'A2', lv: 35, boards: ['dblObj'], see: ['mittelfeld'] },
  { id: 'genitive', ch: 5, tab: '第二格：谁的', title: '第二格：谁的', cefr: 'B1', lv: 81, boards: ['genitive'], see: ['p6', 'c1'] },

  // 六 介词
  { id: 'p4', ch: 6, tab: '时间和去处', cefr: 'A1', lv: 10, boards: ['timePrep', 'woher'], see: ['ordinal'] },
  { id: 'timePrep', ch: 6, tab: 'vor、in、seit、ab', title: '时间介词：vor 两年前，in 一周后', cefr: 'A1', lv: 10, see: ['p4', 'ordinal'] },
  { id: 'p1', ch: 6, tab: '三格介词', cefr: 'A1', lv: 15, boards: ['prepDat'], see: ['p2', 'p3'] },
  { id: 'p2', ch: 6, tab: '四格介词', cefr: 'A1', lv: 15, boards: ['prepAcc'], see: ['p1', 'p3'] },
  { id: 'p3', ch: 6, tab: '双向介词', cefr: 'A2', lv: 32, boards: ['twoway', 'posVerb'], see: ['p1', 'p2'] },
  { id: 'p5', ch: 6, tab: '动词配介词', cefr: 'A2', lv: 41, boards: ['prep'], see: ['daWo'] },
  { id: 'p6', ch: 6, tab: '二格介词', cefr: 'B1', lv: 91, boards: ['genPrep'], see: ['genitive', 'nomPrep'] },
  { id: 'nomPrep', ch: 6, tab: '书面介词', title: '书面介词：aufgrund、infolge', cefr: 'B2', lv: 135, boards: ['nomPrep'], see: ['p6'] },

  // 七 语序和从句
  { id: 'v2', ch: 7, tab: '动词第二位和疑问句', title: '动词放第二位，疑问句', cefr: 'A1', lv: 1, see: ['klammer', 'subClause'] },
  { id: 'questions', ch: 7, tab: '疑问词', title: '疑问词：wer、wen、wem、welcher、was für ein', cefr: 'A1', lv: 1, boards: ['wfrage'], see: ['v2', 'indirect', 'daWo'] },
  { id: 'klammer', ch: 7, tab: '句框', title: '句框：另一半动词放句尾', cefr: 'A1', lv: 8, see: ['modal', 'sep', 'perfekt'] },
  { id: 'nicht', ch: 7, tab: 'nicht 放哪里', title: 'nicht 放哪里', cefr: 'A1', lv: 5, boards: ['nicht'], see: ['kein', 'doch'] },
  { id: 'doch', ch: 7, tab: 'ja、nein、doch', title: 'ja、nein、doch：回答否定问句', cefr: 'A1', lv: 5, boards: ['doch'], see: ['nicht'] },
  { id: 'conj', ch: 7, tab: '连词总表', title: '连词总表：动词放哪里分三类', cefr: 'A2', lv: 23, see: ['subClause', 'connAdv', 'dblConj'] },
  { id: 'subClause', ch: 7, tab: '从句动词放最后', title: '从句：变位动词放最后', cefr: 'A2', lv: 23, see: ['conj', 'relative', 'indirect'] },
  { id: 'particles', ch: 7, tab: '语气词', title: '语气词：doch、mal、ja、denn', cefr: 'A2', lv: 45 },
  { id: 'connAdv', ch: 7, tab: 'deshalb、trotzdem', title: 'deshalb、trotzdem：句首副词', cefr: 'A2', lv: 45, boards: ['connAdv'], see: ['conj'] },
  { id: 'negAdv', ch: 7, tab: '还没和不再', title: 'noch nicht、nicht mehr、noch kein', cefr: 'A2', lv: 45, boards: ['negAdv'], see: ['nicht'] },
  { id: 'alsWenn', ch: 7, tab: 'als 还是 wenn', title: 'als 还是 wenn', cefr: 'B1', lv: 71, boards: ['alsWenn'], see: ['conj'] },
  { id: 'nachdem', ch: 7, tab: 'nachdem、bevor', title: 'nachdem 和 bevor', cefr: 'B1', lv: 71, boards: ['nachdem'], see: ['plq'] },
  { id: 'indirect', ch: 7, tab: '间接疑问句', title: '间接疑问句：ob 和 w- 词', cefr: 'B1', lv: 73, boards: ['indirect'], see: ['subClause'] },
  { id: 'mittelfeld', ch: 7, tab: '句子中间的顺序', title: '句子中间的顺序：时间、原因、方式、地点', cefr: 'B1', lv: 81, see: ['c4', 'nicht'] },
  { id: 'dblConj', ch: 7, tab: '成对的连词', title: '成对的连词：entweder … oder', cefr: 'B1', lv: 111, boards: ['dblConj'], see: ['conj'] },
  { id: 'tempClause', ch: 7, tab: 'während、seit、bis', title: '时间从句：während、seit、bis', cefr: 'B1', lv: 111, boards: ['tempClause'] },
  { id: 'longAttr', ch: 7, tab: '长分词定语', title: '长分词定语：der von ihm geschriebene Brief', cefr: 'B2', lv: 121, see: ['partAdj', 'relative'] },
  { id: 'b2Conj', ch: 7, tab: 'sofern、indem', title: 'sofern、indem、soweit', cefr: 'B2', lv: 165, boards: ['b2Conj'] },
  { id: 'concess', ch: 7, tab: '虽然……但是', title: '让步：zwar … aber、einerseits … andererseits', cefr: 'B2', lv: 171, boards: ['concess'] },
];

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
  const t = BOOK_TEXT[d.id] ?? {};
  const items = [...(old?.items ?? []), ...(t.items ?? [])];
  return { ...d, title: d.title ?? old?.title ?? d.tab, intro: t.intro ?? old?.intro, one: t.one, why: t.why, pic: t.pic, pit: t.pit, items };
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

/** 答错跳转: the entry that explains this grammar system, if any. */
export function entryForSys(sys: GramSys | undefined): string | null {
  if (!sys) return null;
  return ENTRY_DEFS.find((e) => e.boards?.includes(sys))?.id ?? null;
}

/** Lit = battles already ask it at this level, or one of its boards has been shown. */
export function isLit(e: EntryDef, level: number, seen: readonly string[]): boolean {
  return level >= e.lv || !!e.boards?.some((b) => seen.includes(b));
}

/** The 规则怪谈 boards of an entry, as text. */
export function boardsOf(e: EntryDef): { sys: GramSys; title: string; lines: string[] }[] {
  return (e.boards ?? []).flatMap((sys) => {
    const b = BOARDS[sys];
    return b ? [{ sys, title: b.title.replace(/^规则怪谈 · /, ''), lines: b.lines }] : [];
  });
}
