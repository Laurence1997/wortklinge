// 语法书搜索 (1.0.114, Lucas 2026-12-24「12345全做」, 游戏设计「语法书补全和搜索」): one search for the computer (rulesBoard.ts)
// and the phone (mobile/book.ts). It reads everything an entry says: the title, the names course books give it
// (data/rulesBookIndex.ts), headings, tables, text, examples, pitfalls and the 规则怪谈 boards.
//   · Case, ä / ae / a, ß / ss, punctuation and 「…」 make no difference; several words must all occur, in any order.
//   · Order: a name the query matches exactly, then the entries that teach the word (title, heading, table, one-liner),
//     then those that only use it in an example or an explanation.
//   · A German word matches whole words, then beginnings; inside another word (gen in irgend) only when nothing else does.
import { BOOK_INDEX } from '../data/rulesBookIndex';
import { allEntries, boardsOf, type Entry } from './rulesBook';

/** Lower case; Konjunktiv II and Konjunktiv 2 are the same name. */
const lower = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/((?:konjunktivs?|partizips?|futurs?)\s+)(ii?)(?![a-zà-ÿ0-9])/g, (_, name: string, n: string) => name + n.length);
/** ä → ae, ß → ss: the spelling everything is compared in. */
export const foldDe = (s: string) => lower(s).replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c]!);
/** ä → a: only when nothing matched otherwise (fur → für). */
const bareDe = (s: string) => lower(s).replace(/[äöüß]/g, (c) => ({ ä: 'a', ö: 'o', ü: 'u', ß: 'ss' })[c]!);
const TOKEN = /[a-zà-öø-ÿß0-9]+|[\u3400-\u9fff]+/g;
const tokens = (s: string) => lower(s).match(TOKEN) ?? [];
const isZh = (t: string) => /[\u3400-\u9fff]/.test(t);
const keyOf = (s: string) => tokens(s).map(foldDe).join(' ');

/** Names that say the same thing: a query word finds the pages that use any of its group. Per-entry names live in
 *  rulesBookIndex.ts; here are only the terms every page uses in its own text. */
const SAME: string[][] = [
  ['第一格', '一格', '主格', 'nominativ', 'nom'],
  ['第二格', '二格', '属格', 'genitiv', 'gen'],
  ['第三格', '三格', '与格', 'dativ', 'dat'],
  ['第四格', '四格', '宾格', 'akkusativ', 'akk'],
  ['第一虚拟式', 'konjunktiv i', 'konjunktiv 1', 'k1'],
  ['第二虚拟式', 'konjunktiv ii', 'konjunktiv 2', 'k2'],
  ['虚拟式', '虚拟', 'konjunktiv'],
  ['被动', 'passiv'],
  ['完成时', 'perfekt'],
  ['过去式', '过去时', 'präteritum', 'imperfekt'],
  ['过去完成时', 'plusquamperfekt'],
  ['将来时', 'futur'],
  ['过去分词', '第二分词', 'partizip ii', 'partizip 2'],
  ['从句', '副句', 'nebensatz'],
  ['主句', 'hauptsatz'],
  ['命令式', '祈使句', 'imperativ'],
  ['冠词', 'artikel'],
  ['介词', 'präposition'],
  ['代词', 'pronomen'],
  ['连词', 'konjunktion'],
  ['副词', 'adverb'],
  ['形容词', 'adjektiv'],
  ['情态动词', 'modalverb'],
  ['语序', '词序', 'wortstellung'],
  ['复数', 'plural'],
  ['比较级', 'komparativ'],
  ['最高级', 'superlativ'],
  ['原形', '不定式', 'infinitiv'],
  ['阳性', 'maskulin'],
  ['阴性', 'feminin'],
  ['中性', 'neutrum'],
];
/** What a longer Chinese query is cut into («动词第三格» → 动词 + 第三格), and the words that say nothing about the page. */
const ZH_WORDS = [...new Set([...SAME.flat().filter(isZh), '动词', '名词', '数词', '句子', '定语', '状语', '宾语', '主语', '疑问句', '词尾', '词性', '变位', '变格', '前缀', '后缀', '搭配', '位置', '顺序', '最后', '前面', '后面', '时间', '地点', '方向', '原因', '目的', '条件', '结果', '让步', '对比', '否定', '比较', '主动', '不可分', '可分', '单数', '过去', '将来', '现在'])].sort((a, b) => b.length - a.length);
const ZH_EMPTY = /^(?:为什么|什么时候|怎么|怎样|什么|哪些|哪个|时候|区别|用法|意思|规则|语法|德语|的|了|吗|呢|和|或|与|是|用|放|在|要|跟|加)/;
const NUM_WORD = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];

type Kind = 'name' | 'title' | 'head' | 'row' | 'one' | 'board' | 'note' | 'ex' | 'pit';
const WEIGHT: Record<Kind, number> = { name: 110, title: 100, head: 60, row: 52, one: 40, board: 30, note: 14, ex: 12, pit: 10 };
/** The entry teaches the word there; the rest only mentions it. */
const TEACHES = new Set<Kind>(['name', 'title', 'head', 'row', 'one', 'board']);

interface Seg {
  kind: Kind;
  text: string;
  low: string;
  words: string[];
}
interface Doc {
  e: Entry;
  /** A query that is exactly one of these lands here first. The entry's own names (title, course books) count 20 more
   *  than the words it teaches. */
  names: Map<string, number>;
  segs: Seg[];
}

const seg = (kind: Kind, text: string): Seg => ({ kind, text, low: lower(text), words: tokens(text).filter((t) => !isZh(t)).map(foldDe) });

function docOf(e: Entry): Doc {
  const { de = [], zh = [], w = [] } = BOOK_INDEX[e.id] ?? {};
  const names = new Map(w.map((x) => [keyOf(x), 0]));
  for (const x of [e.title, e.tab, ...de, ...zh]) names.set(keyOf(x), 20);
  const segs: Seg[] = [seg('title', e.title), seg('title', e.tab), ...[...de, ...zh, ...w].map((x) => seg('name', x))];
  const add = (kind: Kind, ...xs: Array<string | undefined>) => xs.forEach((x) => x && segs.push(seg(kind, x)));
  add('one', e.one);
  add('note', e.intro, e.why, e.pic);
  add('pit', ...(e.pit ?? []));
  for (const it of e.items) {
    add('head', it.head);
    add('note', it.body, it.mean, it.exc);
    add('ex', ...(it.ex ?? []).map((x) => x.replace('|', '　')));
    if (it.table) {
      add('note', it.table[0].filter(Boolean).join(' · '));
      add('row', ...it.table.slice(1).map((r) => r.filter(Boolean).join(' · ')));
    }
  }
  for (const b of boardsOf(e)) add('board', b.title, ...b.lines);
  return { e, names, segs };
}

let DOCS: Doc[] | null = null;
const docs = () => (DOCS ??= allEntries().map(docOf));

/** A query word: itself, and what counts as the same word (each alternative a list of words that must all be there). */
interface Alt {
  words: string[];
  f: number;
  whole?: boolean;
}
interface Term {
  alts: Alt[];
}
function termOf(raw: string): Term {
  const key = foldDe(raw);
  const alts: Alt[] = [{ words: [key], f: 1 }];
  // An abbreviation nobody typed counts as a whole word only (Genitiv = gen, but not genug).
  for (const g of SAME) if (g.some((x) => keyOf(x) === key)) for (const x of g) if (keyOf(x) !== key) alts.push({ words: tokens(x).map(foldDe), f: 0.8, whole: !isZh(x) && x.length <= 3 });
  if (/^\d+$/.test(raw) && NUM_WORD[+raw]) alts.push({ words: [foldDe(NUM_WORD[+raw])], f: 0.9 });
  return { alts };
}

/** How well one word fits a segment: 1 whole word, less for a beginning; 0 = not there. */
function wordIn(w: string, s: Seg, loose: boolean, whole = false): number {
  if (isZh(w)) return s.low.includes(w) ? 1 : 0;
  if (s.words.includes(w)) return 1;
  if (whole) return 0;
  const named = s.kind === 'name' || s.kind === 'title';
  if (w.length >= 3 && s.words.some((x) => x.startsWith(w))) return named ? 0.6 : 0.3;
  // Präpositionen for a page named «Präposition …», Adverbien for «Adverb»
  if (named && w.length >= 6 && s.words.some((x) => x.length >= 5 && w.length - x.length <= 3 && w.startsWith(x))) return 0.6;
  if (!loose) return 0;
  const b = bareDe(w);
  const bare = tokens(s.text).filter((t) => !isZh(t)).map(bareDe);
  if (bare.includes(b)) return 0.5;
  if (b.length >= 3 && bare.some((x) => x.startsWith(b))) return 0.2;
  return b.length >= 3 && bare.some((x) => x.includes(b)) ? 0.1 : 0;
}
const termIn = (t: Term, s: Seg, loose: boolean) => Math.max(...t.alts.map((a) => a.f * Math.min(...a.words.map((w) => wordIn(w, s, loose, a.whole)))));

export interface BookHit {
  e: Entry;
  /** The entry teaches it (名字、标题、小标题、表格……); false = only mentioned in an example or an explanation. */
  teaches: boolean;
  /** The line it was found in, for the result list. */
  where: string;
}

/** The part of a line around the first word found, at most `max` characters. */
function clip(text: string, terms: Term[], max = 46): string {
  if (text.length <= max) return text;
  const low = foldDe(text);
  const at = Math.min(...terms.flatMap((t) => t.alts.map((a) => low.indexOf(a.words[0]))).filter((i) => i >= 0), text.length);
  const from = Math.max(0, Math.min(at - 12, text.length - max));
  return `${from ? '…' : ''}${text.slice(from, from + max)}${from + max < text.length ? '…' : ''}`;
}

/** Added when the query is exactly one of the entry's names. */
const EXACT = 1000;

function scan(terms: Term[], key: string, loose: boolean): Array<BookHit & { score: number; cover: number }> {
  const phrase = terms.length > 1 ? key : '';
  return docs().flatMap(({ e, names, segs }) => {
    const best = terms.map(() => ({ v: 0, kind: 'note' as Kind }));
    let line = { v: 0, seg: null as Seg | null };
    let n = 0;
    for (const s of segs) {
      const q = terms.map((t) => termIn(t, s, loose));
      q.forEach((x, i) => {
        const v = x * WEIGHT[s.kind];
        if (v > best[i].v) best[i] = { v, kind: s.kind };
      });
      const all = q.every((x) => x > 0);
      if (all) n++;
      // One line with every word says more than the words spread over the page; next to each other, more still.
      const v = (q.reduce((a, b) => a + b, 0) / terms.length) * WEIGHT[s.kind] * (all ? (phrase && keyOf(s.text).includes(phrase) ? 1.3 : 1) : 0.3);
      if (v > line.v) line = { v, seg: s };
    }
    const cover = best.filter((b) => b.v > 0).length / terms.length;
    if (!cover) return [];
    const spread = (best.reduce((a, b) => a + b.v, 0) / terms.length) * 0.6;
    // Equally good: the entry learnt first comes first (bei: 三格介词 before 条件).
    const score = (names.has(key) ? EXACT + names.get(key)! : 0) + Math.max(line.v, spread) + Math.min(n, 12) * 0.8 - e.lv * 0.05;
    const teaches = names.has(key) || (cover === 1 && best.every((b) => TEACHES.has(b.kind)));
    return [{ e, teaches, where: line.seg ? clip(line.seg.text, terms) : '', score, cover }];
  });
}

/** 动词第三格 → 动词, 第三格. Single characters left over are dropped. */
function cut(t: string): string[] {
  if (!isZh(t) || t.length < 4) return [t];
  const out: string[] = [];
  let left = '';
  for (let rest = t; rest; ) {
    const word = ZH_WORDS.find((x) => rest.startsWith(x));
    const step = word ?? rest.match(ZH_EMPTY)?.[0];
    if (step) {
      out.push(left, word ?? '');
      left = '';
    } else left += rest[0];
    rest = rest.slice(step?.length ?? 1);
  }
  const words = [...out, left].filter((x) => x.length > 1);
  return words.length ? words : [t];
}
/** The last resort: every pair of characters is a word. */
const pairs = (t: string) => (isZh(t) && t.length >= 4 ? [...t].slice(0, -1).map((_, i) => t.slice(i, i + 2)) : [t]);

/** Search the book. Best first; the pages that only mention the word come after those that teach it. */
export function searchBook(query: string): BookHit[] {
  const raw = tokens(query);
  if (!raw.length) return [];
  const key = raw.map(foldDe).join(' ');
  const full = (xs: string[], loose: boolean) => scan(xs.map(termOf), key, loose).filter((x) => x.cover === 1);
  let hits = full(raw, false);
  const parts = raw.flatMap(cut);
  if (parts.length > raw.length && !hits.some((x) => x.score >= EXACT)) {
    const byId = new Map(hits.map((x) => [x.e.id, x]));
    for (const x of full(parts, false)) if ((byId.get(x.e.id)?.score ?? 0) < x.score) byId.set(x.e.id, x);
    hits = [...byId.values()];
  }
  if (!hits.length) hits = full(raw, true);
  if (!hits.length) {
    // Not every word is in the book (Wechselpräposition erklären), or a Chinese name nobody wrote that way.
    const xs = raw.flatMap(pairs);
    hits = scan(xs.map(termOf), key, false).filter((x) => x.cover >= 0.5);
    const top = Math.max(0, ...hits.map((x) => x.cover));
    hits = hits.filter((x) => x.cover === top);
  }
  return hits.sort((a, b) => Number(b.teaches) - Number(a.teaches) || b.score - a.score).map(({ e, teaches, where }) => ({ e, teaches, where }));
}

/** The entries only (tests). */
export const searchEntries = (query: string): Entry[] => searchBook(query).map((x) => x.e);

/** Result list: this many entries that teach the word are shown at once, the rest is folded. */
export const TEACH_MAX = 8;

/** The names course books give an entry, without those its title says already (「课本里叫……」). */
export function bookNames(e: Entry): string[] {
  const { de = [], zh = [] } = BOOK_INDEX[e.id] ?? {};
  return [...de, ...zh].filter((x) => !lower(e.title).includes(lower(x)));
}

/** The whole entry is about the query (its title or a course-book name says it): it opens at the top. Otherwise it opens
 *  at the line the word was found in. */
export function isAbout(e: Entry, query: string): boolean {
  const { de = [], zh = [] } = BOOK_INDEX[e.id] ?? {};
  const words = tokens(query).map(foldDe);
  return [e.title, e.tab, ...de, ...zh].some((x) => {
    const s = seg('name', x);
    return words.every((w) => (isZh(w) ? s.low.includes(w) : s.words.includes(w)));
  });
}

/** Buttons, levels, links and other lines around the entry's own text (computer and phone). */
const NO_MARK = '.rb-nav, .rb-see, .rb-crumb, .rb-practice, .rb-lv, .rb-stat, .rb-aka, .m-row, .m-book-it, .m-label, .m-muted, .m-btn';

/** The words of `query` marked in an opened entry; folded parts around the best line open. Returns that line's element to
 *  scroll to, or null when the page has none of the words. */
export function markHits(root: HTMLElement, query: string): HTMLElement | null {
  const terms = tokens(query).map(termOf);
  if (!terms.length) return null;
  // A table row is one line, whatever its cells are made of.
  const blockOf = (n: Node) => n.parentElement?.closest<HTMLElement>('tr') ?? n.parentElement?.closest<HTMLElement>('button, p, summary, h3, b, div') ?? root;
  const blocks = new Map<HTMLElement, Text[]>();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.parentElement?.closest(NO_MARK)) continue;
    const b = blockOf(n);
    blocks.set(b, [...(blocks.get(b) ?? []), n as Text]);
  }
  const rate = (loose: boolean) =>
    [...blocks].map(([el, texts]) => {
      const s = seg(el.closest('tr') || el.matches('b, summary, h3') ? 'head' : 'note', texts.map((t) => t.data).join(' '));
      return { el, texts, q: terms.map((t) => termIn(t, s, loose)) };
    });
  let rated = rate(false);
  if (!rated.some((r) => r.q.some((x) => x > 0))) rated = rate(true);
  const sum = (q: number[]) => q.reduce((a, b) => a + b, 0);
  const top = Math.max(0, ...rated.map((r) => sum(r.q)));
  if (!top) return null;
  // Only the lines that say as much of the query as the best one (warten auf: not every «auf» on the page).
  const lines = rated.filter((r) => sum(r.q) >= top - 0.01);
  const teaches = (el: HTMLElement) => (el.closest('tr') ? 2 : el.matches('b, summary, h3') ? 1 : 0);
  let first: HTMLElement | null = null;
  let rank = -1;
  for (const { el, texts } of lines) {
    for (const t of texts) markText(t, terms);
    if (el.matches('h3, .m-big')) continue;
    if (teaches(el) > rank) [first, rank] = [el, teaches(el)];
  }
  for (let d = first?.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
  return first;
}

function markText(t: Text, terms: Term[]): void {
  const zh = terms.flatMap((x) => x.alts.flatMap((a) => a.words.filter(isZh)));
  const de = terms.flatMap((x) => x.alts.flatMap((a) => a.words.filter((w) => !isZh(w))));
  const out: Array<string | HTMLElement> = [];
  const mark = (s: string) => {
    const m = document.createElement('mark');
    m.className = 'rb-hit';
    m.textContent = s;
    return m;
  };
  let found = false;
  let last = 0;
  for (const m of t.data.matchAll(/[A-Za-zÀ-ÖØ-öø-ÿß0-9]+|[\u3400-\u9fff]+/g)) {
    const w = m[0];
    const at = m.index!;
    const key = w === 'II' ? '2' : w === 'I' ? '1' : foldDe(w);
    if (isZh(w)) {
      let i = 0;
      while (i < w.length) {
        const hit = zh.filter((z) => w.startsWith(z, i)).sort((a, b) => b.length - a.length)[0];
        if (!hit) {
          i++;
          continue;
        }
        out.push(t.data.slice(last, at + i), mark(hit));
        last = at + i + hit.length;
        i += hit.length;
        found = true;
      }
    } else if (de.some((d) => key === d || (d.length >= 3 && (key.startsWith(d) || bareDe(w) === bareDe(d))))) {
      out.push(t.data.slice(last, at), mark(w));
      last = at + w.length;
      found = true;
    }
  }
  if (!found) return;
  out.push(t.data.slice(last));
  t.replaceWith(...out);
}
