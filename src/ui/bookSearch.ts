// 语法书搜索 (1.0.114, Lucas 2026-12-24「12345全做」, 游戏设计「语法书补全和搜索」): one search for the computer (rulesBoard.ts)
// and the phone (mobile/book.ts). It reads everything an entry says: the title, the names course books give it
// (data/rulesBookIndex.ts), headings, tables, text, examples, pitfalls and the 规则怪谈 boards.
//   · Case, ä / ae / a, ß / ss, punctuation and 「…」 make no difference; several words must all occur, in any order.
//   · Order: a name the query matches exactly, then the entries that teach the word (title, heading, table, one-liner),
//     then those that only use it in an example or an explanation.
//   · A German word matches whole words, then beginnings; inside another word (gen in irgend) only when nothing else does.
//   · Words around the question are left out («als和wenn的区别», «lassen 怎么用»), long words are cut («动词第三格»,
//     «Reflexivverben», «reinkommen»), a term typed wrong is taken for the nearest one («Konjuktiv»), and a phrase
//     inside a longer query counts («um zu lernen»). A verb form names its verb («trank», verbForm.ts).
import { levenshtein } from '../core/grading';
import { BOOK_INDEX } from '../data/rulesBookIndex';
import { allEntries, boardsOf, entryById, type Entry } from './rulesBook';
import { verbForms } from './verbForm';

/** Lower case; Konjunktiv II and Konjunktiv 2 are the same name, so are 时间状语从句 and 时间从句. */
const lower = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/(时间|地点|原因|条件|让步|目的|结果|方式)状语从句/g, '$1从句')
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
  ['被动', '被动态', '被动语态', 'passiv'],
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
  ['连词', '连接词', 'konjunktion'],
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
/** The Chinese names and words the index lists. */
const ZH_NAMES = new Set(Object.values(BOOK_INDEX).flatMap(({ zh = [], w = [] }) => [...zh, ...w].flatMap(tokens).filter((x) => isZh(x) && x.length > 1)));
/** What a Chinese query is cut into: «动词第三格» → 动词 + 第三格. */
const ZH_WORDS = [
  ...new Set([
    ...SAME.flat().filter(isZh),
    ...ZH_NAMES,
    ...['动词', '名词', '数词', '句子', '定语', '状语', '宾语', '主语', '疑问句', '词尾', '词性', '变位', '变格', '前缀', '后缀', '搭配', '位置', '顺序', '最后', '前面', '后面', '时间', '地点', '方向', '原因', '目的', '条件'],
    ...['结果', '让步', '对比', '否定', '比较', '主动', '不可分', '可分', '单数', '过去', '将来', '现在', '书面语', '口语'],
    // 去德国, 让他修, 被批评, 比我高
    ...['去', '让', '被', '比'],
  ]),
].sort((a, b) => b.length - a.length);
/** The words around the question, which say nothing about the page: «als 和 wenn 的区别», «形容词词尾变化规则». */
const ZH_EMPTY = /^(?:什么时候|为什么|怎么|怎样|如何|什么|哪些|哪个|哪种|哪里|哪儿|哪|时候|区别|区分|分别|判断|不同|用法|意思|规则|规律|变化|总结|大全|例句|例子|练习|常用|语法|德语|还是|或者|和|或|与|跟|的|了|吗|呢|是|用|放|在|要|加|说|读|写|变|表示|表达|表|没有)/;
const DE_EMPTY = new Set(['oder', 'und', 'vs', 'unterschied', 'unterschiede', 'gebrauch', 'verwendung', 'bedeutung', 'regel', 'regeln', 'grammatik', 'deutsch', 'beispiel', 'beispiele']);
const NUM_WORD = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];

type Kind = 'name' | 'title' | 'head' | 'row' | 'one' | 'board' | 'note' | 'ex' | 'pit';
const WEIGHT: Record<Kind, number> = { name: 110, title: 100, head: 60, row: 52, one: 40, board: 30, note: 14, ex: 12, pit: 10 };
/** The entry teaches the word there; the rest only mentions it. */
const TEACHES = new Set<Kind>(['name', 'title', 'head', 'row', 'one', 'board']);

interface Seg {
  kind: Kind;
  text: string;
  low: string;
  /** The German words, folded, and the whole line as one key (for words next to each other). */
  words: string[];
  key: string;
  /** The German words without their dots (für → fur), made when first needed. */
  bare?: string[];
}
interface Doc {
  e: Entry;
  /** A query that is exactly one of these lands here first. The entry's own names (title, course books) count more than
   *  the words it teaches. */
  names: Map<string, number>;
  /** The same names without the words around them, in any order: kein oder nicht = nicht 和 kein. */
  cores: Map<string, number>;
  segs: Seg[];
  /** Everything on the page, to pass over the pages without the word: a search runs at every key. */
  low: string;
  words: string[];
  /** A page that is one long table (413 combinations): a row counts only with every word in it. */
  list: boolean;
}

/** Added when the query is exactly one of the entry's names; OWN: its title or a course-book name. */
const EXACT = 1000;
const OWN = 45;

function seg(kind: Kind, text: string): Seg {
  const all = tokens(text);
  return { kind, text, low: lower(text), words: all.filter((t) => !isZh(t)).map(foldDe), key: all.map(foldDe).join(' ') };
}

function docOf(e: Entry): Doc {
  const { de = [], zh = [], w = [] } = BOOK_INDEX[e.id] ?? {};
  const names = new Map<string, number>();
  const cores = new Map<string, number>();
  for (const [xs, n] of [[w, 0], [[e.title, e.tab, ...de, ...zh], OWN]] as const)
    for (const x of xs) {
      names.set(keyOf(x), n);
      const core = coreOf(tokens(x));
      if (core.length === 2 || core.length === 3) cores.set(coreKey(core), n);
    }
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
  return { e, names, cores, segs, low: segs.map((s) => s.low).join('\n'), words: [...new Set(segs.flatMap((s) => s.words))], list: segs.filter((s) => s.kind === 'row').length > 100 };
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
  // 名词性物主代词 is not about 词性.
  if (isZh(w)) return (w === '词性' ? s.low.replace(/[名动]词性/g, '') : s.low).includes(w) ? 1 : 0;
  if (s.words.includes(w)) return 1;
  if (whole) return 0;
  const named = s.kind === 'name' || s.kind === 'title';
  if (w.length >= 3 && s.words.some((x) => x.startsWith(w))) return named ? 0.6 : 0.3;
  // Präpositionen for a page named «Präposition …», Adverbien for «Adverb»
  if (named && w.length >= 6 && s.words.some((x) => x.length >= 5 && w.length - x.length <= 3 && w.startsWith(x))) return 0.6;
  if (!loose) return 0;
  const b = bareDe(w);
  const bare = (s.bare ??= tokens(s.text).filter((t) => !isZh(t)).map(bareDe));
  if (bare.includes(b)) return 0.5;
  if (b.length >= 3 && bare.some((x) => x.startsWith(b))) return 0.2;
  return b.length >= 3 && bare.some((x) => x.includes(b)) ? 0.1 : 0;
}
/** False = no line of the page has the word (wordIn, for a whole page). */
const onPage = (t: Term, d: Doc) =>
  t.alts.some((a) => a.words.every((w) => (isZh(w) ? d.low.includes(w) : d.words.some((x) => x === w || (!a.whole && ((w.length >= 3 && x.startsWith(w)) || (w.length >= 6 && x.length >= 5 && w.startsWith(x))))))));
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

interface Found extends BookHit {
  score: number;
  cover: number;
}
/** Pages with every word of `words`; `some`: with any of them. */
function scan(words: string[], { loose = false, some = false } = {}): Found[] {
  const terms = words.map(termOf);
  const key = words.map(foldDe).join(' ');
  const core = coreKey(words);
  const phrase = terms.length > 1 ? key : '';
  return docs().flatMap((d) => {
    const { e, names, cores, segs, list } = d;
    if (!loose && !(some ? terms.some((t) => onPage(t, d)) : terms.every((t) => onPage(t, d)))) return [];
    const best = terms.map(() => ({ v: 0, kind: 'note' as Kind }));
    let line = { v: 0, seg: null as Seg | null };
    let n = 0;
    for (const s of segs) {
      const q = terms.map((t) => termIn(t, s, loose));
      const all = q.every((x) => x > 0);
      if (list && s.kind === 'row' && !all) continue;
      if (all) n++;
      q.forEach((x, i) => {
        const v = x * WEIGHT[s.kind];
        if (v > best[i].v) best[i] = { v, kind: s.kind };
      });
      // One line with every word says more than the words spread over the page; next to each other, more still.
      const v = (q.reduce((a, b) => a + b, 0) / terms.length) * WEIGHT[s.kind] * (all ? (phrase && s.key.includes(phrase) ? 1.3 : 1) : 0.3);
      if (v > line.v) line = { v, seg: s };
    }
    const cover = best.filter((b) => b.v > 0).length / terms.length;
    if (some ? !cover : cover < 1) return [];
    const spread = (best.reduce((a, b) => a + b.v, 0) / terms.length) * 0.6;
    // Equally good: the entry learnt first comes first (bei: 三格介词 before 条件).
    const named = names.get(key) ?? cores.get(core);
    const score = (named === undefined ? 0 : EXACT + named) + Math.max(line.v, spread) + Math.min(n, 12) * 0.8 - e.lv * 0.05;
    const teaches = named !== undefined || (cover === 1 && best.every((b) => TEACHES.has(b.kind)));
    return [{ e, teaches, where: line.seg ? clip(line.seg.text, terms) : '', score, cover }];
  });
}

/** 动词第三格 → 动词, 第三格; 的区别 → nothing. Single characters left over are dropped, unless only a word like 动词 would
 *  remain (弱变化动词). */
function cutZh(t: string): string[] {
  const out: string[] = [];
  let left = '';
  let lost = false;
  const drop = () => {
    if (left.length > 1) out.push(left);
    else if (left) lost = true;
    left = '';
  };
  for (let rest = t; rest; ) {
    const word = ZH_WORDS.find((x) => rest.startsWith(x));
    const step = word ?? rest.match(ZH_EMPTY)?.[0];
    if (step) {
      drop();
      if (word) out.push(word);
    } else left += rest[0];
    rest = rest.slice(step?.length ?? 1);
  }
  drop();
  return lost && out.length === 1 && !ZH_NAMES.has(out[0]) ? [t] : out;
}
/** The words a query is about: als 和 wenn 的区别 → als, wenn. Nothing left = the query as it is. */
function coreOf(raw: string[]): string[] {
  const out = raw.flatMap((t) => (isZh(t) ? cutZh(t) : DE_EMPTY.has(foldDe(t)) || (t === 'zwischen' && raw.includes('unterschied')) ? [] : [t]));
  return out.length ? out : raw;
}
/** The same words in any order, 三格 and Dativ alike. */
const coreKey = (words: string[]) =>
  words
    .map(foldDe)
    .map((k) => (words.length > 1 ? (SAME.find((g) => g.some((x) => keyOf(x) === k))?.[0] ?? k) : k))
    .sort()
    .join(' ');

/** German words the titles and the index use; `terms`: only the names of things (Konjunktiv, Reflexivpronomen). */
let KNOWN: { all: Set<string>; terms: Set<string> } | null = null;
const known = () =>
  (KNOWN ??= {
    all: new Set([...docs().flatMap((d) => d.segs.filter((s) => s.kind === 'name' || s.kind === 'title').flatMap((s) => s.words)), ...SAME.flat().flatMap((x) => tokens(x).filter((t) => !isZh(t)).map(foldDe))]),
    terms: new Set([...Object.values(BOOK_INDEX).flatMap((x) => x.de ?? []), ...SAME.flat()].flatMap((x) => tokens(x).filter((t) => !isZh(t) && t.length > 4).map(foldDe))),
  });
/** Reflexivverben → reflexiv + verben, reinkommen → rein + kommen: when both halves are words of the index. */
function splitDe(raw: string): string[] {
  const t = foldDe(raw);
  const is = (x: string) => [x, x.replace(/(?:en|e|n|s)$/, '')].find((y) => y.length > 2 && known().all.has(y));
  for (let i = t.length - 4; !isZh(t) && i >= 3; i--) {
    const [a, b] = [is(t.slice(0, i)), is(t.slice(i))];
    if (a && b) return [a, b];
  }
  return [raw];
}
/** Konjuktiv → konjunktiv: the nearest term, one letter off (two in a long word). */
function fixTypo(raw: string): string {
  const t = foldDe(raw);
  if (isZh(t) || t.length < 5 || known().all.has(t)) return raw;
  const near = [...known().terms].filter((w) => w[0] === t[0] && Math.abs(w.length - t.length) < 3).map((w) => ({ w, d: levenshtein(t, w) }));
  const best = near.sort((a, b) => a.d - b.d)[0];
  return best && best.d <= (t.length > 8 ? 2 : 1) ? best.w : raw;
}

/** The last resort: every pair of characters is a word. */
const pairs = (t: string) => (isZh(t) && t.length >= 4 ? [...t].slice(0, -1).map((_, i) => t.slice(i, i + 2)) : [t]);

/** Search the book. Best first; the pages that only mention the word come after those that teach it. */
export function searchBook(query: string): BookHit[] {
  const raw = tokens(query);
  if (!raw.length) return [];
  const found = new Map<string, Found>();
  const add = (xs: Found[]) => {
    for (const x of xs) {
      const old = found.get(x.e.id);
      found.set(x.e.id, old ? { ...(old.score >= x.score ? old : x), teaches: old.teaches || x.teaches } : x);
    }
  };
  const full = (xs: string[], loose = false) => add(scan(xs, { loose }));
  const some = (ok: (x: Found) => boolean) => [...found.values()].some(ok);
  const taught = () => some((x) => x.teaches);
  full(raw);
  const core = coreOf(raw);
  const same = core.join(' ') === raw.join(' ');
  // One word cut out of a longer one says less than the longer one (规则动词 → 动词), if a page has that.
  if (!same && !some((x) => x.score >= EXACT) && (core.length > 1 || raw.length > 1 || !taught())) full(core);
  if (!taught()) {
    const cut = core.flatMap(splitDe);
    if (cut.length > core.length) full(cut);
  }
  // trank, gekommen, wurde operiert: a verb form no page has as its own name.
  if (!some((x) => x.score >= EXACT))
    for (const { page, note } of verbForms(raw)) {
      const e = entryById(page);
      if (e) found.set(page, { e, teaches: true, where: note, score: EXACT / 2, cover: 1 });
    }
  if (!found.size) full(raw, true);
  if (!taught() && core.some((w) => fixTypo(w) !== w)) full(core.map(fixTypo));
  // um zu lernen, in oder nach Deutschland: part of the query is a phrase the book has as a name; the longest one counts.
  if (!some((x) => x.score >= EXACT))
    for (let n = raw.length - 1; n > 1; n--) {
      const parts = raw.slice(n - 1).map((_, i) => raw.slice(i, i + n));
      const named = parts.flatMap((p) => scan(p).filter((x) => x.score >= EXACT));
      add(named.map((x) => ({ ...x, score: x.score - EXACT / 2 })));
      if (named.length) break;
    }
  // 人称代词变格, wegen dem Wetter: no page says all of it, but a word has a page of its own; the longer word says more.
  if (!taught() && core.length > 1 && core.length < 4)
    add(core.filter((w) => isZh(w) || w.length > 4 || core.some(isZh)).flatMap((w) => scan([w]).filter((x) => x.score >= EXACT)).map((x) => ({ ...x, score: x.score - EXACT / 2 })));
  if (!found.size) {
    // Not every word is in the book (Wechselpräposition erklären), or a Chinese name nobody wrote that way.
    const part = scan(core.flatMap(splitDe).flatMap(pairs), { some: true }).filter((x) => x.cover >= 0.5);
    const top = Math.max(0, ...part.map((x) => x.cover));
    add(part.filter((x) => x.cover === top));
  }
  return [...found.values()].sort((a, b) => Number(b.teaches) - Number(a.teaches) || b.score - a.score).map(({ e, teaches, where }) => ({ e, teaches, where }));
}

/** The pronunciation pages (发音) a query names: Umlaut, 重音, «ch 怎么读». */
export function soundHits<T extends { names?: string[] }>(query: string, pages: T[]): T[] {
  const raw = tokens(query);
  const keys = [raw, coreOf(raw)].map((x) => x.map(foldDe).join(' '));
  return raw.length ? pages.filter((p) => p.names?.some((n) => keys.includes(keyOf(n)))) : [];
}

/** What the search box shows, on the computer and on the phone: the entries that teach it, those that only use it, and
 *  the pronunciation pages. These go first unless an entry has the query in its name (词尾: the endings, then how they
 *  sound; 重音: how it sounds, then the prefixes). */
export function searchAll<T extends { names?: string[] }>(query: string, soundPages: T[]): { teach: BookHit[]; rest: BookHit[]; sounds: T[]; soundFirst: boolean } {
  const hits = searchBook(query);
  const teach = hits.filter((x) => x.teaches);
  const sounds = soundHits(query, soundPages);
  return { teach, rest: hits.filter((x) => !x.teaches), sounds, soundFirst: sounds.length > 0 && !(teach.length && isAbout(teach[0].e, query)) };
}

/** The line on top of an entry opened from a verb form: 「trank：trinken 的过去式（trinken · trank · getrunken）」. */
export const formNote = (query: string, id: string): string => verbForms(tokens(query)).find((v) => v.page === id)?.note ?? '';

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
  const names = [e.title, e.tab, ...de, ...zh].map((x) => seg('name', x));
  return readings(query).some((words) => names.some((s) => words.map(foldDe).every((w) => (isZh(w) ? s.low.includes(w) : s.words.includes(w)))));
}

/** What the search may have looked for: the words as typed, without those around them, cut, a typo put right. */
function readings(query: string): string[][] {
  const raw = tokens(query);
  const core = coreOf(raw);
  return [raw, core, core.flatMap(splitDe), core.map(fixTypo)];
}

/** Buttons, levels, links and other lines around the entry's own text (computer and phone). */
const NO_MARK = '.rb-nav, .rb-see, .rb-crumb, .rb-practice, .rb-lv, .rb-stat, .rb-aka, .m-row, .m-book-it, .m-label, .m-muted, .m-btn';

/** The words of `query` marked in an opened entry; folded parts around the best line open. Returns that line's element to
 *  scroll to, or null when the page has none of the words. */
export function markHits(root: HTMLElement, query: string): HTMLElement | null {
  // A table row is one line, whatever its cells are made of.
  const blockOf = (n: Node) => n.parentElement?.closest<HTMLElement>('tr') ?? n.parentElement?.closest<HTMLElement>('button, p, summary, h3, b, div') ?? root;
  const blocks = new Map<HTMLElement, Text[]>();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.parentElement?.closest(NO_MARK)) continue;
    const b = blockOf(n);
    blocks.set(b, [...(blocks.get(b) ?? []), n as Text]);
  }
  const rate = (terms: Term[], loose: boolean) =>
    [...blocks].map(([el, texts]) => {
      const s = seg(el.closest('tr') || el.matches('b, summary, h3') ? 'head' : 'note', texts.map((t) => t.data).join(' '));
      return { el, texts, q: terms.map((t) => termIn(t, s, loose)) };
    });
  // The first reading of the query the page has every word of, otherwise the one it has most of.
  const tries = [false, true].flatMap((loose) =>
    readings(query).map((words) => {
      const terms = words.map(termOf);
      const rated = rate(terms, loose);
      return { terms, rated, share: terms.filter((_, i) => rated.some((r) => r.q[i] > 0)).length / (terms.length || 1) };
    }),
  );
  const { terms, rated } = tries.reduce((a, b) => (b.share > a.share ? b : a));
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
