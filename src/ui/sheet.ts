// 答题页 (1.0.108, 游戏设计「界面减法版 · 战斗画面」): one question outside a fight — 篝火复习, 考官筛选, 入学测试 — on the same
// paper as in a fight. The question keeps its line before and after the answer, the right answer is the biggest thing on
// the page, what you wrote stands small under it, and the key that goes on sits where 「写」 was. Nothing jumps.
import type { Question } from '../core/combat';
import type { Word } from '../core/types';
import { fullForm, fullFormLong, hasArticleQuestion } from '../data/words';
import { askLine, doneLine, ems, fitLine, gapWidth, longOptions, markDiff, type DonePart } from './battleLine';
import { h, umlautButtons } from './dom';
import { lineEl, mineEl } from './lineEl';

type Row = HTMLElement | string;

/** Width of the page inside its panel (px) and the height the big line may take. */
const TEXT = 870, ROOM = 110;

export interface SheetRows {
  /** Where you are, and what it came to so far (right). */
  at: Row;
  sum?: Row;
  /** 0–1: how much of the round is done. */
  bar?: number;
  /** The answer before, when the page went straight on. */
  last?: Row;
  task?: Row;
  line: Row;
  /** Its Chinese first, then notes. */
  under?: Row[];
  /** The box under the line, or the right answer standing in its place. */
  entry?: Row;
  /** Reasons, under the answer. */
  notes?: Row[];
  uml?: HTMLElement;
  keys: Row[];
}

export function answerSheet(r: SheetRows): HTMLElement {
  return h(
    'div.qs',
    h('div.qs-at', h('span', r.at), h('span', r.sum ?? '')),
    r.bar === undefined ? '' : h('div.qs-bar', h('div', { style: `width:${Math.round(Math.max(0, Math.min(1, r.bar)) * 100)}%` })),
    h('div.qs-last', r.last ?? ''),
    r.task ? h('div.qs-task', r.task) : '',
    r.line,
    ...(r.under ?? []).filter(Boolean).map((x, i) => (typeof x === 'string' ? h(i ? 'div.bt-note2' : 'div.bt-zh', x) : x)),
    r.entry ? h('div.qs-entry', r.entry) : '',
    ...(r.notes ?? []).filter(Boolean).map((x) => (typeof x === 'string' ? h('div.bt-why', x) : x)),
    h('div.qs-keys', r.uml ?? h('span'), h('span.qs-go', ...r.keys)),
  );
}

/** A text box on the paper: an underline, no frame. Enter sends what is in it; an empty one is not sent. */
export function answerBox(o: { hint?: string; send: (v: string) => void }): HTMLInputElement {
  return enterSends(h('input.duel.bt-in', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: o.hint ?? '' }) as HTMLInputElement, o.send);
}

/** The same for a whole sentence: it breaks into rows and the box grows with them. */
export function sentenceBox(o: { text: string; typed: (v: string) => void; send: (v: string) => void }): HTMLTextAreaElement {
  const el = enterSends(h('textarea.duel.bt-in', { rows: 1, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }) as HTMLTextAreaElement, o.send);
  const fit = () => {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  };
  el.value = o.text;
  el.addEventListener('input', () => (o.typed(el.value), fit()));
  window.setTimeout(fit, 0);
  return el;
}

function enterSends<T extends HTMLInputElement | HTMLTextAreaElement>(el: T, send: (v: string) => void): T {
  el.addEventListener('keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (e.key !== 'Enter' || e.isComposing) return; // Enter that commits an IME (pinyin) composition
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat && el.value.trim()) send(el.value);
  });
  return el;
}

/** 「下一个 ↵」: takes the focus, so Enter goes on. */
export function nextKey(label: string, go: () => void): HTMLButtonElement {
  const b = h('button.btn.primary.duel-next', { onclick: go }, label) as HTMLButtonElement;
  b.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) b.click();
  });
  return b;
}

/** The question of a review: its sentence with the blank typed in place (or a line of its own under it), and the box. */
export function askRows(q: Question, send: (v: string) => void, zh?: Row): Pick<SheetRows, 'task' | 'line' | 'under' | 'entry' | 'uml'> & { box: HTMLInputElement } {
  const ask = askLine(q);
  const fs = sizeOf(q);
  const box = answerBox({ hint: q.withArticle ? 'der / die / das + 名词' : '', send });
  const inLine = ask.mode === 'gap' && ask.gaps === 1;
  if (inLine) {
    box.classList.add('gap');
    const grow = () => (box.style.width = `${Math.min(TEXT, gapWidth(box.value, fs, 1))}px`);
    box.addEventListener('input', grow);
    grow();
  }
  // Two blanks are typed in one box under a line that is long already.
  if (!inLine && ask.mode === 'gap') box.classList.add('two');
  // 德语释义: the Chinese is a tap away, at the end of the letters' row, as in a fight.
  const letters = q.defHint ? h('div.bt-letters', q.defHint, zh ? h('span', zh) : '') : zh ? h('div.bt-zh', zh) : '';
  return {
    box,
    task: bare(ask.task),
    line: lineEl(ask.parts, fs, inLine ? { gap: () => box } : {}),
    under: [...ask.under, q.formHint ? h('div.bt-note2', q.formHint) : '', letters],
    entry: inLine ? undefined : box,
    uml: umlautButtons(box),
  };
}

/** A question with a few answers to choose from (语法补考): the keys 1–9 pick them too. */
export function pickRows(q: Question, send: (v: string) => void): Pick<SheetRows, 'task' | 'line' | 'under' | 'entry'> {
  const ask = askLine(q);
  return { task: bare(ask.task), line: lineEl(ask.parts, sizeOf(q)), under: ask.under, entry: optionEls(q, (o) => h('button.bt-opt', { type: 'button', onclick: () => send(o) })) };
}

/** The answers side by side, or one under the other when they are sentences. */
function optionEls(q: Question, button: (o: string) => HTMLElement): HTMLElement {
  const row = h(`div.bt-opts${longOptions(q) ? '.long' : ''}`);
  q.options!.forEach((o, i) => {
    const b = button(o);
    b.append(h('kbd', String(i + 1)), h('span', o));
    row.append(b);
  });
  return row;
}

/** The same question once it is answered: the right words in their place. */
export function doneRows(q: Question, ok: boolean, typed: string, right: string, word: Word | undefined, tail?: HTMLElement): Pick<SheetRows, 'task' | 'line' | 'under' | 'entry' | 'notes'> {
  const ask = askLine(q);
  const d = doneLine(q, ask, ok, [typed], right);
  const under: Row[] = [...ask.under];
  // A Chinese question turned into its German answer keeps its text under it.
  const asked = ask.parts.map((p) => p.s).join('').trim();
  if (ask.mode === 'line' && !ok && asked) under.unshift(asked);
  if (q.zhHidden && !under.includes(q.zhHidden)) under.push(q.zhHidden);
  return { task: bare(ask.task), line: lineEl(d.parts, sizeOf(q), { word, done: true, whole: ask.mode === 'line', tail }), under, ...(ask.mode === 'options' ? { entry: optionEls(q, (o) => h(`button.bt-opt${o === right ? '.right' : o === typed ? '.wrong' : ''}`, { type: 'button', tabindex: -1, disabled: true })) } : { notes: [wrote(d.mine, typed)] }) };
}

/** 「复习：打出空里的词」: the page's title says 复习 already. */
const bare = (task: string) => task.replace(/^复习(：| · )/, '');

/** One size for a question and for its answer: the largest at which the sentence with its blank and the whole one with
 *  its loudspeaker take the same number of rows, so what stands under the line stays where it was. */
function sizeOf(q: Question): number {
  const ask = askLine(q);
  const open = ask.parts.map((p) => (p.k === 'gap' ? GAP : p.s)).join(''), whole = `${q.full ?? q.gram?.full ?? q.answer ?? ''}${GAP}`;
  const blank = ask.gaps === 1 ? gapWidth('', 36, 1) + 8 : 130, sound = 48;
  for (const s of [36, 32, 29]) {
    const n = rowsOf(open, s, blank);
    if (n === rowsOf(whole, s, sound) && n * s * 1.28 <= ROOM) return s;
  }
  return Math.min(36, fitLine(ems(open), ask.gaps * blank, TEXT, ROOM), fitLine(ems(whole), sound, TEXT, ROOM));
}

const GAP = '\u0001';

/** How many rows a text takes at size `s`, broken at its spaces like the browser does (monospace, letters .5 px tighter);
 *  GAP is something `px` wide in it. */
export function rowsOf(text: string, s: number, px: number, width = TEXT): number {
  const wide = (t: string) => [...t].reduce((n, c) => n + (c === GAP ? px : ems(c) * s - 0.5), 0);
  let n = 1, x = 0;
  for (const word of text.split(' ')) {
    const w = wide(word), at = x ? x + wide(' ') : 0;
    if (at + w <= width) x = at + w;
    else {
      n += (x ? 1 : 0) + Math.floor(w / width);
      x = w % width;
    }
  }
  return n;
}

/** The right form of a word where the box was, big and in its colour; what differs from `typed` is marked. */
export function wordAnswer(w: Word, typed: string, tail?: HTMLElement): { entry: HTMLElement; mine: Row } {
  const full = fullForm(w), more = fullFormLong(w).slice(full.length);
  const d = markDiff(full, typed);
  const parts: DonePart[] = typed.trim() ? d.right : [{ k: 'fix', s: full }];
  const el = lineEl(parts, Math.min(40, fitLine(ems(full) + 2, 0, TEXT, 60)), { word: w, done: true, whole: true });
  if (more) el.append(h('small', more));
  if (tail) el.append(tail);
  return { entry: el, mine: wrote(d.mine, typed) };
}

/** 「你写的：…」, or 「你没写」. */
function wrote(mine: DonePart[], typed: string): Row {
  return mine.length ? mineEl(mine) : typed.trim() ? '' : h('div.bt-mine', '你没写');
}

/** The hint in an empty box for a word asked by its Chinese. */
export const wordHint = (w: Word): string => (hasArticleQuestion(w) ? 'der / die / das + 名词' : '写出德语');
