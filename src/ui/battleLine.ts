/** 界面减法版 (1.0.108, 游戏设计「界面减法版 · 战斗画面」): under the stage lies one sheet of paper with one big line on it.
 *  This file turns a question into that line (its text, its blanks, the small lines under it), and an answer into the
 *  right line with the changed words marked plus what the player wrote. No DOM here, so every question shape is tested
 *  in test/battleLine.test.ts. */
import { splitSentenceZh, type Question } from '../core/combat';
import { levenshtein, normalize } from '../core/grading';
import { typoMark } from '../core/screen';
import { wholeNote } from '../core/whole';

/** text · gap (a blank to fill) · hint (the word to use, small, beside its blank) · mark (the word being asked) ·
 *  sound (heard, not shown) · chip (one block of a sentence to put in order). */
export interface LinePart {
  k: 'text' | 'gap' | 'hint' | 'mark' | 'sound' | 'chip';
  s: string;
}

/** gap = typed in the line itself · line = typed on a line of its own under it · boxes = several labelled boxes ·
 *  options = picked · say = read aloud · none = nothing to answer. */
export type AskMode = 'gap' | 'line' | 'boxes' | 'options' | 'say' | 'none';

export interface AskLine {
  /** What to do, one small line. */
  task: string;
  parts: LinePart[];
  /** Small lines right under the big one: the sentence's Chinese first, then notes. */
  under: string[];
  mode: AskMode;
  gaps: number;
}

const ARTICLES = ['der', 'die', 'das'];
const CJK = /[\u3400-\u9fff]/;

/** Cuts a line at its blanks. 「___ (trinken)」 keeps the word to use as a small hint beside the blank. */
export function gapParts(line: string): LinePart[] {
  const out: LinePart[] = [];
  line.split(/_{3,}/).forEach((piece, i) => {
    let s = piece;
    if (i) {
      out.push({ k: 'gap', s: '' });
      const m = /^\s*[(（]([^()（）]+)[)）]/.exec(s);
      if (m) {
        out.push({ k: 'hint', s: m[1].trim() });
        s = s.slice(m[0].length);
      }
    }
    if (s) out.push({ k: 'text', s });
  });
  return out;
}

/** 「Ich sehe ___ Mann.（jeder，每个）」: a note in Chinese brackets at the end goes under the line. A note right after a
 *  blank stays with it (gapParts makes it the blank's hint). */
export function tailNote(s: string): { line: string; note: string } {
  const m = /^([\s\S]*\S)\s*[（〔]([^（）〔〕]*)[）〕]\s*$/.exec(s);
  return m && !/_{3,}$/.test(m[1]) ? { line: m[1], note: m[2] } : { line: s, note: '' };
}

/** The asked word inside its sentence (its form may differ: trinken → trinke), or null. */
export function markWord(sentence: string, word: string): LinePart[] | null {
  const de = word.replace(/^(der|die|das|\(?sich\)?) /i, '').trim().toLowerCase();
  if (!de) return null;
  const stem = de.slice(0, Math.max(4, de.length - 2));
  const toks = sentence.split(/(\s+)/);
  const bare = (t: string) => t.toLowerCase().replace(/^[„“"»«(]+|[.,!?;:…“”"»«)]+$/g, '');
  let i = toks.findIndex((t) => bare(t) === de);
  if (i < 0) i = toks.findIndex((t) => bare(t).startsWith(stem));
  if (i < 0) return null;
  const m = /^([„“"»«(]*)([\s\S]*?)([.,!?;:…“”"»«)]*)$/.exec(toks[i])!;
  const parts: LinePart[] = [
    { k: 'text', s: toks.slice(0, i).join('') + m[1] },
    { k: 'mark', s: m[2] },
    { k: 'text', s: m[3] + toks.slice(i + 1).join('') },
  ];
  return parts.filter((p) => p.s);
}

const text = (s: string): LinePart[] => (s ? [{ k: 'text', s }] : []);

/** The big line of a question. */
export function askLine(q: Question): AskLine {
  const sz = splitSentenceZh(q);
  // 德语释义: the definition is the clue, so it stands under the sentence like a Chinese line, not in the small task line.
  const def = q.defDe ? ` · 释义：${q.defDe}` : '';
  if (def && !sz.zh && sz.prompt.endsWith(def)) (sz.prompt = sz.prompt.slice(0, -def.length)), (sz.zh = q.defDe!);
  const [first, ...extra] = sz.prompt.split('\n');
  const base = q.item ? 'none' : q.echo?.say ? 'say' : q.options ? 'options' : q.boxes?.length ? 'boxes' : 'line';
  const make = (parts: LinePart[], under: string[], task = first): AskLine => {
    const gaps = parts.filter((p) => p.k === 'gap').length;
    const lines = [sz.zh ?? '', ...under, ...extra.map((x) => x.replace(/^（([\s\S]*)）$/, '$1'))].map((x) => x.trim()).filter(Boolean);
    return {
      task: (gaps > 1 ? task.replace('（空格隔开）', '') : task).trim(),
      parts,
      under: lines.filter((x, i) => lines.indexOf(x) === i),
      mode: base === 'line' && gaps ? 'gap' : base,
      gaps,
    };
  };
  const focus = q.focus ?? '';

  // 告示 / 信 / 文章 / 图表: the text hangs over the stage under its own title, so the paper asks the question and nothing
  // the board already says.
  if (q.gram?.passage) {
    const at = q.gram.sys === 'notice' ? first.indexOf(' · ') : -1;
    return at > 0 ? make(text(first.slice(at + 3)), [], first.slice(0, at)) : make([], []);
  }
  if (q.type === 'saying' && q.say) return make([...text(`${q.say.a} `), { k: 'gap', s: '' }], [q.say.zh], '接句怪：它喊了上半句，接上下半句 · 答对必暴击');
  if (q.type === 'conj') {
    const m = /^(\S+) … \((.+)\)$/.exec(focus);
    if (m) return make([...text(`${m[1]} `), { k: 'gap', s: '' }, { k: 'hint', s: m[2] }], [], first.replace(/ ___（[^（）]*）$/, ''));
  }
  if (q.type === 'plural' && focus.endsWith('die …')) return make([...text(focus.replace(/…$/, '')), { k: 'gap', s: '' }], [], first.replace(/（带 die）$/, ''));
  if (q.write === 'slot' && q.slot) return make(gapParts(q.slot.frame), []);
  if (q.write === 'order' || / {2}\/ {2}/.test(focus)) {
    const { line, note } = tailNote(focus);
    const chips = (x: string) => x.split(/\s+\/\s+/).map((s): LinePart => ({ k: 'chip', s: s.trim() })).filter((p) => p.s);
    // 「Heute ___.　　regnet  /  es  /  den ganzen Tag」: the line is finished in its blank, the blocks stand under it.
    const lead = /^([\s\S]*_{3,}\S*)\s+([\s\S]+)$/.exec(line);
    return make(lead ? [...gapParts(lead[1]), { k: 'text', s: '\n' }, ...chips(lead[2])] : chips(line), [note]);
  }
  if (q.chain) {
    const m = /^(.+?)（(.+?)）→ (.+)$/.exec(focus);
    if (m) return make([...text(`${m[1]} → `), { k: 'gap', s: '' }], [`${m[2]} → ${m[3]}`]);
  }
  if (q.pool === 'split') {
    const m = /^拆词：(.+?) 由哪两部分组成？(.*)$/.exec(first);
    if (m) return make(text(m[1]), [tailNote(focus).line], `拆词：由哪两部分组成？${m[2]}`);
  }
  if (q.scrambled || first.startsWith('近义影')) {
    const at = focus.lastIndexOf('  ·  ');
    if (at > 0) return make(text(focus.slice(0, at).replace(/ {2,}/g, ' ')), [focus.slice(at + 5)]);
  }
  if (q.gram?.sys === 'struct' && /…\s*\n/.test(focus)) {
    const [lead, ...src] = focus.split('\n');
    return make([...text(lead.replace(/…\s*$/, '')), { k: 'gap', s: '' }], [src.join(' ').trim()]);
  }
  // 词族秘境 「这两句该用哪个」: both sentences are the big text, their Chinese stands under them.
  if (/^① .*_{3,}.*\n② .*_{3,}/.test(focus)) {
    const [one, two] = focus.split('\n').map(tailNote);
    return make([...gapParts(one.line), { k: 'text', s: '\n' }, ...gapParts(two.line)], [`① ${one.note}　② ${two.note}`]);
  }
  // 「听整句，选出 X 的意思：「…」」: the sentence is the big line, the word in it is marked.
  if (q.type === 'pickZh' && !q.gram) {
    const m = /^([\s\S]*?)：「([\s\S]+)」$/.exec(first);
    if (m) return make(markWord(m[2], focus) ?? text(m[2]), [], m[1].replace(/^听整句，/, ''));
  }
  const heard = /^[🔊🎧]\s*/u.exec(focus);
  if (heard) {
    const rest = focus.slice(heard[0].length).replace(/^(……|…|？)$/, '');
    return make([{ k: 'sound', s: '' }, ...text(rest)], []);
  }
  if (q.echo) {
    const m = /^(\S+)\s{2,}(\/.*\/)$/.exec(focus);
    if (m) return make(text(m[1]), [m[2]]);
  }

  const [line0, ...rest] = focus.split('\n');
  const { line, note } = tailNote(line0);
  const under = [...rest.map((x) => x.trim().replace(/^（([\s\S]*)）$/, '$1')), note, q.whole ? wholeNote(q.whole) : ''];
  const parts = gapParts(line);
  // 选冠词: 「___ Wasser」, so the answer lands where it belongs (not before a German definition, which has its own nouns).
  if (!q.zhHidden && !q.defHint && q.options?.length === 3 && ARTICLES.every((a) => q.options!.includes(a)) && !CJK.test(line) && !parts.some((p) => p.k === 'gap'))
    return make([{ k: 'gap', s: '' }, ...text(` ${line}`)], under);
  return make(parts, under);
}

// ---- the answered line -------------------------------------------------------------------------------

/** text · ok (the answer, right) · fix (what should have been there) · bad (what was written wrong) · off (改一次: wrong
 *  here, what belongs there is not told). `at` underlines the one letter that differs. */
export interface DonePart {
  k: 'text' | 'ok' | 'fix' | 'bad' | 'off' | 'hint' | 'mark' | 'chip' | 'sound';
  s: string;
  at?: [number, number];
}

const tokens = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const tokKey = (t: string) => normalize(t).replace(/[^a-z0-9]/g, '');

/** Word by word: which words of the right line are missing or changed in what was typed, and which typed words are not in
 *  it (longest common run, so one moved word is one mark). Case, punctuation and ae / oe / ue / ss don't matter. */
export function markDiff(right: string, typed: string): { right: DonePart[]; mine: DonePart[] } {
  const a = tokens(right), b = tokens(typed);
  if (!b.length) return { right: right.trim() ? [{ k: 'text', s: right.trim() }] : [], mine: [] };
  const A = a.map(tokKey), B = b.map(tokKey);
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ra: DonePart[] = [], rb: DonePart[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && A[i] === B[j]) {
      ra.push({ k: 'text', s: a[i++] });
      rb.push({ k: 'text', s: b[j++] });
    } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) {
      ra.push({ k: 'fix', s: a[i++] });
    } else {
      rb.push({ k: 'bad', s: b[j++] });
    }
  }
  // One word a letter off: the letter itself is underlined.
  const fixes = ra.filter((p) => p.k === 'fix'), bads = rb.filter((p) => p.k === 'bad');
  if (fixes.length === 1 && bads.length === 1 && levenshtein(tokKey(fixes[0].s), tokKey(bads[0].s)) === 1) {
    const m = typoMark(bads[0].s, fixes[0].s);
    if (m.bad) fixes[0].at = [m.pre.length, m.pre.length + m.bad.length];
    else if (m.extra) bads[0].at = [m.pre.length, m.pre.length + 1];
  }
  return { right: glue(ra), mine: glue(rb) };
}

/** Neighbouring words of one kind become one part, so a yellow run has no holes. */
function glue(parts: DonePart[]): DonePart[] {
  const out: DonePart[] = [];
  parts.forEach((p, i) => {
    const s = i < parts.length - 1 ? `${p.s} ` : p.s;
    const last = out[out.length - 1];
    if (last && last.k === p.k && !last.at && !p.at) last.s += s;
    else out.push({ ...p, s });
  });
  // The space belongs outside the mark.
  return out.flatMap((p) => (p.k !== 'text' && p.s.endsWith(' ') ? [{ ...p, s: p.s.trimEnd() }, { k: 'text' as const, s: ' ' }] : [p]));
}

/** 改一次: something is missing at this place. */
export const MISSING = '‸';
const FOLD: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/** Where `typed` leaves `right`, letter by letter, and at how many places. */
function lettersOff(right: string, typed: string): { parts: DonePart[]; n: number } {
  // ei for ie: both letters are marked, not one gap and one letter.
  const R = right.toLowerCase(), T = typed.toLowerCase();
  const s = [...T].findIndex((c, i) => c !== R[i]);
  if (s >= 0 && T.length === R.length && T[s] === R[s + 1] && T[s + 1] === R[s] && T.slice(s + 2) === R.slice(s + 2))
    return { parts: [{ k: 'text' as const, s: typed.slice(0, s) }, { k: 'off' as const, s: typed.slice(s, s + 2) }, { k: 'text' as const, s: typed.slice(s + 2) }].filter((p) => p.s), n: 1 };
  // Kaese for Käse is one way to write it: with ä as ae when that fits better, else ä is a letter of its own (Apfel).
  const tries = [false, true].map((fold) => {
    const cut = (x: string) => [...x].flatMap((c, i) => [...(fold ? FOLD[c.toLowerCase()] ?? c.toLowerCase() : c.toLowerCase())].map((l) => ({ l, i })));
    const a = cut(right).filter((x) => /[\p{L}\d]/u.test(x.l)), b = cut(typed);
    const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i].l === b[j].l ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const off = new Set<number>(), gap = new Set<number>();
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i].l === b[j].l) i++, j++;
      else {
        // Everything up to the next letter they share: written instead of it, or left out.
        const at = j;
        let lost = 0;
        while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i].l === b[j].l)) {
          if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) i++, lost++;
          else {
            if (/[\p{L}\d]/u.test(b[j].l)) off.add(b[j].i);
            j++;
          }
        }
        if (lost && ![...Array(j - at).keys()].some((k) => off.has(b[at + k].i))) gap.add(at < b.length ? b[at].i : typed.length);
      }
    }
    return { off, gap };
  });
  const { off, gap } = tries.reduce((x, y) => (y.off.size + y.gap.size < x.off.size + x.gap.size ? y : x));
  const parts: DonePart[] = [];
  const put = (k: 'text' | 'off', c: string) => {
    const last = parts[parts.length - 1];
    if (last?.k === k && last.s !== MISSING && c !== MISSING) last.s += c;
    else parts.push({ k, s: c });
  };
  [...typed].forEach((c, i) => {
    if (gap.has(i)) put('off', MISSING);
    put(off.has(i) ? 'off' : 'text', c);
  });
  if (gap.has(typed.length)) put('off', MISSING);
  return { parts, n: off.size + gap.size };
}

/** 改一次 (1.0.125): what the player wrote with the places that are wrong marked, and nothing of what belongs there. Of
 *  several right answers the closest one counts. */
export function whereOff(rights: string[], typed: string): DonePart[] {
  const near = rights.map((r) => [levenshtein(normalize(r), normalize(typed)), r] as const).sort((x, y) => x[0] - y[0])[0]?.[1] ?? '';
  const a = tokens(near), b = tokens(typed);
  // zuhause and zu Hause are one word here.
  for (const [x, y] of [[a, b], [b, a]])
    for (let i = 0; i + 1 < x.length; i++) if (y.some((t) => tokKey(t) === tokKey(x[i] + x[i + 1]))) x.splice(i, 2, `${x[i]} ${x[i + 1]}`);
  // How far two words are apart: 0 the same, 1 nothing in common.
  const far = (x: string, y: string) => {
    const X = tokKey(x), Y = tokKey(y);
    return X === Y ? 0 : 0.3 + (0.7 * levenshtein(X, Y)) / Math.max(X.length, Y.length, 1);
  };
  const ONE = 0.55;
  const D = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length; i >= 0; i--)
    for (let j = b.length; j >= 0; j--) {
      if (i === a.length || j === b.length) D[i][j] = ONE * (a.length - i + b.length - j);
      else D[i][j] = Math.min(far(a[i], b[j]) + D[i + 1][j + 1], ONE + D[i + 1][j], ONE + D[i][j + 1]);
    }
  const out: DonePart[] = [];
  const add = (parts: DonePart[]) => out.push(...(out.length ? [{ k: 'text' as const, s: ' ' }] : []), ...parts);
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const both = i < a.length && j < b.length ? far(a[i], b[j]) + D[i + 1][j + 1] : Infinity;
    if (both <= D[i][j] + 1e-9) {
      const x = a[i++], y = b[j++];
      const { parts, n } = tokKey(x) === tokKey(y) ? { parts: [{ k: 'text' as const, s: y }], n: 0 } : lettersOff(x, y);
      // A short word (dem for den) and one that is another word altogether are wrong as a whole.
      add(tokKey(y).length > 3 && n <= Math.max(1, Math.floor(tokKey(x).length / 3)) ? parts : [{ k: n || tokKey(x) !== tokKey(y) ? 'off' : 'text', s: y }]);
    } else if (i < a.length && ONE + D[i + 1][j] <= D[i][j] + 1e-9) {
      i++;
      if (out[out.length - 1]?.s !== MISSING) add([{ k: 'off', s: MISSING }]);
    } else add([{ k: 'off', s: b[j++] }]);
  }
  return out;
}

/** … of a whole question, blank by blank (`typed`: what stood in each). */
export function offLine(q: Question, typed: string[]): DonePart[] {
  const rights = [q.answer ?? '', ...(q.alts ?? [])];
  const ask = askLine(q);
  if (ask.gaps > 1 && typed.length === ask.gaps) {
    const want = blankAnswers(ask.parts, rights[0], q.full ?? q.gram?.full);
    return typed.flatMap((x, i) => [...(i ? [{ k: 'text' as const, s: ' … ' }] : []), ...(x.trim() ? whereOff([want[i] ?? ''], x) : [{ k: 'off' as const, s: MISSING }])]);
  }
  // du nimst, die Apfel: the du and the die are on the paper. So is the rest of a line that was written whole into its blank.
  const lead = q.type === 'conj' ? /^(ich|du|er|sie|es|wir|ihr)\s+(?=\S)/i : q.type === 'plural' ? /^die\s+(?=\S)/i : null;
  const mine = ((ask.gaps === 1 && readBlanks(ask.parts, typed[0] ?? '')) || typed).join(' ').trim();
  return whereOff(rights, lead ? mine.replace(lead, '') : mine);
}

/** 只听 and 影读 once they are answered: what was only heard stands on the paper, with the word in its blank. */
export const onPaper = (q: Question): Question =>
  q.byEar ? { ...q, listen: undefined, focus: q.listen!.replace(/\s*… mmh …\s*/, ' ___ ').replace(/___ (?=[.,!?;:])/, '___').trim() } : q.extra === 'shadow' ? { ...q, listen: undefined, focus: q.full! } : q;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');

/** The words that stand in a line's blanks, read out of the whole sentence; null when it is not that line. */
function readBlanks(parts: LinePart[], sentence: string): string[] | null {
  const own = parts.filter((p) => p.k === 'gap' || (p.k === 'text' && p.s.trim()));
  if (!own.some((p) => p.k === 'text' && tokKey(p.s))) return null;
  const re = own.map((p) => (p.k === 'gap' ? '(.+?)' : esc(p.s.trim()))).join('\\s*').replace(/\\?[.!?]$/, '');
  const m = new RegExp(`^\\s*${re}\\s*[.!?]?\\s*$`, 'i').exec(sentence);
  return m ? m.slice(1).map((x) => x.trim()) : null;
}

/** What belongs in each blank: read out of the full sentence when it lines up with the question, else the answer cut up. */
export function blankAnswers(parts: LinePart[], answer: string, full?: string): string[] {
  const n = parts.filter((p) => p.k === 'gap').length;
  if (!n) return [];
  const pair = n === 2 ? /^① (.+) · ② (.+)$/.exec(answer) : null;
  if (pair) return [pair[1], pair[2]];
  const read = readBlanks(parts, answer) ?? (n > 1 && full ? readBlanks(parts, full) : null);
  if (read) return read;
  if (n === 1) return [answer];
  const cut = answer.split(/\s*…\s*/).filter(Boolean);
  if (cut.length === n) return cut;
  const toks = tokens(answer.replace(/…/g, ' '));
  if (toks.length < n) return Array.from({ length: n }, (_, i) => toks[i] ?? '');
  return [...toks.slice(0, n - 1), toks.slice(n - 1).join(' ')];
}

export interface DoneLine {
  /** The line as it stands after the answer: the right words in their place, the changed ones marked. */
  parts: DonePart[];
  /** What the player wrote, the wrong words marked; [] when it was right, picked, or left empty. */
  mine: DonePart[];
}

/** The line once it is answered. `typed` = what stood in each blank (or the one line). `right` = the verdict's right
 *  answer. Lines that only ask (a Chinese word, a sentence to turn round) become the German answer when it was wrong and
 *  stay as they are when it was right — the player's own line then holds it. */
export function doneLine(q: Question, ask: AskLine, ok: boolean, typed: string[], right: string): DoneLine {
  const keep = ask.parts.filter((p) => p.k !== 'hint').map((p): DonePart => ({ k: p.k as DonePart['k'], s: p.s }));
  if (ask.gaps) {
    const answers = blankAnswers(ask.parts, q.answer ?? right, q.full ?? q.gram?.full);
    const own = typed.length === 1 && ask.gaps === 1 ? readBlanks(ask.parts, typed[0]) ?? typed : typed; // the whole sentence written into its blank
    const mine: DonePart[] = [];
    let i = -1;
    // The break in front of the blocks goes with them; the one between two sentences (词族秘境) stays.
    const chips = ask.parts.some((p) => p.k === 'chip');
    const parts = ask.parts.filter((p) => p.k !== 'hint' && p.k !== 'chip' && !(chips && p.s === '\n')).flatMap((p): DonePart[] => {
      if (p.k !== 'gap') return [{ k: p.k, s: p.s }];
      i += 1;
      const want = answers[i] ?? '';
      const got = (own[i] ?? '').trim();
      const same = normalize(got) === normalize(want);
      if (ok || (ask.gaps > 1 && same)) return [{ k: 'ok', s: same || ask.mode === 'options' ? want : got || want }];
      if (ask.mode === 'options') return [{ k: 'fix', s: want }];
      const d = markDiff(want, got);
      if (got) mine.push(...(mine.length ? [{ k: 'text' as const, s: ' … ' }] : []), ...d.mine);
      return got ? d.right : [{ k: 'fix', s: want }];
    });
    return { parts, mine };
  }
  if (ok || ask.mode !== 'line') return { parts: keep, mine: [] };
  const got = (typed[0] ?? '').trim();
  // 造句 has no one right sentence: the line keeps asking, the notes say what was missing. A 小错 comes with its correction.
  if (q.write === 'compose' || (q.prompt97 && right === got)) return { parts: keep, mine: got ? [{ k: 'text', s: got }] : [] };
  const d = markDiff(right, got);
  return { parts: d.right, mine: [...d.right, ...d.mine].some((p) => p.k !== 'text') ? d.mine : [] };
}

const shownKey = (s: string) => normalize(s).replace(/\s+/g, ' ');
/** All words of `part` stand in `line`, in order (the key words of two blanks: 「Kannst du mir … helfen」). */
function inOrder(line: string, part: string): boolean {
  const words = line.split(' ');
  let i = 0;
  for (const w of part.split(' ')) {
    const j = words.indexOf(w, i);
    if (j < 0) return false;
    i = j + 1;
  }
  return true;
}

/** The reasons under the line: the verdict's notes without what the paper already says (the big line, the right option,
 *  the boxes of 墨水风暴 with their right forms). */
export function whyNotes(q: Question, notes: string[], shown: string): string[] {
  const big = shownKey(q.boxes?.length || q.options ? `${shown} ${q.answer ?? ''}` : shown);
  const out: string[] = [];
  for (const n of notes) {
    if (!n || n === '没有作答' || n === q.full || n === q.answer || n === q.gram?.full) continue; // 没有作答: the line 「你没写」 says it
    const stopped = q.boxes?.length ? /^(第 \d+ 个写错了(?:，连写到这里停|（[^）]*）))：/.exec(n) : null;
    if (stopped) {
      out.push(stopped[1]);
      continue;
    }
    if (q.say && n.startsWith(`${q.say.a} ${q.say.b}`)) continue;
    const m = /^(正确答案|正确语序|原句|正确拼法|完整说法|全部|要带冠词)：([\s\S]*)$/.exec(n);
    if (!m) {
      out.push(n);
      continue;
    }
    const half = /（这次只挡一半）$/.test(m[2]);
    const body = m[2].replace(/（[^（）]*）$/, '');
    if (!big.includes(shownKey(body)) && !(q.pat && inOrder(big, shownKey(body)))) out.push(n);
    else if (m[1] === '要带冠词') out.push('要带上冠词');
    else if (half) out.push('这次只挡一半');
  }
  // A note that stands inside another one is said already (「词都对，顺序不对。…」 ends with the rule itself).
  return out.filter((x, i) => !out.some((y, j) => j !== i && y.includes(x) && (y.length > x.length || j < i)));
}

// ---- size --------------------------------------------------------------------------------------------

/** Options that are sentences stand one under the other (one long meaning among short ones does not). */
export const longOptions = (q: Question): boolean => {
  const n = (q.options ?? []).map(ems);
  return n.length > 0 && Math.max(...n) > 22 && Math.min(...n) > 12;
};

/** Width in em at the paper's face: JetBrains Mono 0.6 a letter, Chinese 1. */
export function ems(s: string): number {
  let n = 0;
  for (const ch of s) n += CJK.test(ch) || /[\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.6;
  return n;
}

/** The sizes the big line comes in (px). */
export const LINE_STEPS = [44, 40, 36, 32, 29, 26, 24, 22];

/** Font size of the big line: one line down to 32 px, else the largest step whose lines fit in `room` px of height.
 *  `gapPx` = the width the blanks take. */
export function fitLine(em: number, gapPx: number, width: number, room: number): number {
  for (const s of LINE_STEPS) if (s >= 32 && em * s + gapPx <= width) return s;
  for (const s of LINE_STEPS) {
    if (s > 36) continue;
    const lines = Math.ceil((em * s + gapPx) / (width * 0.93));
    if (lines * s * 1.28 <= room) return s;
  }
  return LINE_STEPS[LINE_STEPS.length - 1];
}

/** How wide a blank is: 8 letters at least (240 px for one blank, 170 px for two), growing with what is typed — never
 *  from the answer's length, which would give it away. */
export function gapWidth(typed: string, size: number, gaps: number): number {
  return Math.round(Math.max(gaps > 1 ? 170 : 240, 8 * 0.6 * size, (ems(typed) + 1.2) * size));
}
