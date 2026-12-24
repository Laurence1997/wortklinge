// 小作文 (1.0.115, 游戏设计「小作文分文体、自己改一遍」): one page from the task to the text put right. You write; the AI marks
// what is wrong and says why; you mend it yourself, with the right form a click away; then a rule, not the AI, looks at what
// became of the marked places. Esc puts the page away and nothing is lost.

import { essayFrame, formNotes, marksOf, sameText, type EssaySave, type Mark, type Repair } from '../core/essay';
import { targetsUsed } from '../core/gram/writeTag';
import { wordCount } from '../core/gram/trialReport';
import type { GameState } from '../core/state';
import type { Word } from '../core/types';
import { ESSAY_BY_ID, KIND_ZH, phrasesFor, type EssayAsk, type EssayTask } from '../data/essayTasks';
import type { EntryDef } from '../data/rulesBookDefs';
import type { EssayGrade } from '../net/aiTutor';
import { h } from './dom';
import { replyBox } from './replyBox';
import { nextKey } from './sheet';

export interface EssayPage {
  task: EssayTask;
  words: Word[];
  /** Grammar points to try. */
  targets: EntryDef[];
  text: string;
  /** write → the AI reads → mend (when it marked something) → done. */
  step: 'write' | 'mend' | 'done';
  busy?: boolean;
  /** Why it was not handed in, or not read. */
  err?: string;
  /** The text the AI read, and what it said. */
  sent: string;
  said?: EssayGrade;
  marks: Mark[];
  /** Marks whose right form was looked at. */
  opened: Set<number>;
  repairs: Repair[];
  /** What came of it: the grammar book, XP, words reviewed. */
  notes: string[];
  /** Words already credited, and whether the text is among the kept ones. */
  credited: Set<string>;
  kept?: boolean;
  /** Tasks put back for another one. */
  skipped: string[];
}

export interface EssayActs {
  draft: (text: string) => void;
  /** To the AI. */
  send: () => void;
  /** The second version, by rule. */
  check: () => void;
  /** Back to the text: to the marked places, or to what is still missing. */
  mend: () => void;
  swap: () => void;
  next: () => void;
  leave: () => void;
}

export const newEssayPage = (task: EssayTask, words: Word[], targets: EntryDef[], text = '', skipped: string[] = []): EssayPage => ({
  task, words, targets, text, skipped, step: 'write', sent: '', marks: [], opened: new Set(), repairs: [], notes: [], credited: new Set(),
});

const names = (es: EntryDef[]) => es.map((e) => `「${e.tab}」`).join('、');

/** The situation, whom it is for, and the points (ticked once the AI has read the text). */
export function askEl(t: EssayAsk, got?: boolean[]): HTMLElement {
  return h(
    'div.es-task',
    h('p', t.zh),
    h('ul.es-points', ...t.points.map((x, i) => h(`li${got ? (got[i] ? '.ok' : '.no') : ''}`, x, got && !got[i] ? h('b', '（没写到）') : ''))),
    h('div.small.muted', `${essayFrame(t)}。`),
  );
}

/** What the AI and the rules say about the text as a whole. */
export function saidEl(t: EssayAsk, text: string, said?: EssayGrade, grammar = ''): HTMLElement | '' {
  const rows = [
    ['语气', [...formNotes(t, text), said?.tone ?? ''].filter(Boolean).join(' ')],
    ['条理', said?.flow ?? ''],
    ['语法', grammar],
  ].filter(([, x]) => x);
  return rows.length ? h('div.es-verdict', ...rows.map(([k, x]) => h('div', h('b', k), x))) : '';
}
function verdictEl(p: EssayPage): HTMLElement | '' {
  const { used, missed } = targetsUsed(p.text, p.targets);
  return saidEl(p.task, p.text, p.said, [used.length ? `用上了${names(used)}。` : '', missed.length ? `没看到${names(missed)}。` : ''].join(''));
}

/** A text with some of its places marked: the mistakes, numbered like the list under it, or what was put right. */
export function markedText(text: string, marks: Mark[], fixed = false): HTMLElement {
  const el = h('div.es-text');
  let at = 0;
  marks.forEach((m, i) => {
    if (!m.at || m.at[0] < at) return; // inside the one before: it only stands in the list
    el.append(text.slice(at, m.at[0]), h(fixed ? 'mark.ok' : 'mark', text.slice(m.at[0], m.at[1]), fixed ? '' : h('sup', String(i + 1))));
    at = m.at[1];
  });
  el.append(text.slice(at));
  return el;
}

/** Each mistake with its reason; the right form comes at a click, unless it is among the opened ones. */
export function marksEl(marks: Mark[], opened: Set<number>, repairs: Repair[] = []): HTMLElement {
  const row = (m: Mark, i: number): HTMLElement => {
    const li = h(repairs[i] === 'ok' ? 'li.ok' : 'li');
    const draw = () => {
      const open = opened.has(i);
      li.replaceChildren(
        ...[
          m.bad ? h('b', `「${m.bad}」`) : '',
          m.why,
          open ? h('span.es-fix', `改成「${m.fix}」`) : '',
          m.fix && !open ? h('button.btn.ghost.tiny', { type: 'button', onclick: () => (opened.add(i), draw()) }, '看改法') : '',
        ].filter(Boolean),
      );
    };
    draw();
    return li;
  };
  return h('ol.es-marks', ...marks.map(row));
}

/** What became of each marked place. */
function repairsEl(p: EssayPage): HTMLElement {
  const said = (m: Mark, r: Repair) =>
    r === 'ok'
      ? `「${m.bad}」改成了「${m.fix}」。`
      : r === 'changed'
        ? `${m.bad ? `「${m.bad}」` : '这里'}换了写法。${m.fix ? `AI 的改法是「${m.fix}」。` : ''}`
        : `${m.bad ? `「${m.bad}」` : '这里'}还没改。${m.fix ? `应该是「${m.fix}」。` : ''}${m.why}`;
  return h('ol.es-marks', ...p.marks.map((m, i) => h(`li.${p.repairs[i]}`, said(m, p.repairs[i]))));
}

/** A button that folds something out under the box, without touching what is being typed. */
function fold(label: string, body: () => HTMLElement): { btn: HTMLElement; el: HTMLElement } {
  const el = h('div', { hidden: true });
  const btn = h('button.btn.ghost', { type: 'button', onclick: () => {
    if (!el.firstChild) el.append(body());
    el.hidden = !el.hidden;
    btn.classList.toggle('on', !el.hidden);
  } }, label);
  return { btn, el };
}

const phrasesEl = (t: EssayTask) => h('div.es-phrases', ...phrasesFor(t).flatMap(([de, zh]) => [h('b', de), h('span.muted', zh)]));

const keptEl = (kept: NonNullable<EssaySave['kept']>) =>
  h('div.es-kept', ...[...kept].reverse().map((k) => {
    const t = ESSAY_BY_ID[k.id];
    return h('details', h('summary', `${k.day.slice(5)}　${t ? `${KIND_ZH[t.kind]}：${t.zh}` : ''}`), h('div.es-text', k.text));
  }));

export function essayPage(p: EssayPage, state: GameState, tag: (w: Word) => HTMLElement, acts: EssayActs): HTMLElement {
  const wrap = h('div.essay', askEl(p.task, p.said?.points));
  if (p.busy) {
    wrap.append(h('div.es-text', p.text), h('p.muted', 'AI 在看……可以先放着，看完会告诉你。'));
    return wrap;
  }
  if (p.step === 'done') return doneStep(p, wrap, acts);
  const mend = p.step === 'mend';
  const box = replyBox({ state, multi: true, lines: 20, onEsc: acts.leave, onSend: mend ? acts.check : acts.send, send: mend ? '改好了 Ctrl+↵' : '交给 AI 批改 Ctrl+↵' });
  box.input.value = p.text;
  if (p.task.kind !== 'forum') box.input.placeholder = '（Enter 换行，Ctrl + Enter 交）';
  const count = h('span.small.muted.es-count');
  const drawCount = () => (count.textContent = `${wordCount(box.input.value)} / 约 ${p.task.words} 词`);
  drawCount();
  box.input.addEventListener('input', () => (acts.draft(box.input.value), drawCount()));
  const phrases = fold('常用句', () => phrasesEl(p.task));
  const more = h('div.row.es-more', count, phrases.btn);
  const err = p.err ? h('div.feedback.no', p.err) : '';
  if (mend) {
    more.append(h('button.btn.ghost', { type: 'button', onclick: acts.check }, '不改了，看改好的'));
    wrap.append(
      verdictEl(p),
      h(
        'div.es-mend',
        // The reasons first: under a long letter they would be out of sight.
        h('div', marksEl(p.marks, p.opened, p.repairs), markedText(p.sent, p.marks)),
        h('div', box.el, err, more, phrases.el, h('p.small.muted', '自己改，改完再交。这一遍不问 AI，只对标出来的地方。')),
      ),
    );
    return wrap;
  }
  if (p.words.length) wrap.append(h('div.row.es-words', h('span.small', '用得上就用：'), ...p.words.map(tag)));
  if (p.targets.length) wrap.append(h('div.small', `试着用上：${names(p.targets)}。`));
  wrap.append(box.el, err, more, phrases.el);
  // With something written, another task is asked for twice.
  const swap = h('button.btn.ghost', { type: 'button', onclick: () => {
    if (box.input.value.trim() && !swap.classList.contains('sure')) {
      swap.classList.add('sure');
      swap.textContent = '真的换？写的就没了';
    } else acts.swap();
  } }, '换一题');
  more.append(swap);
  const old = state.essay?.kept ?? [];
  if (old.length) {
    const kept = fold(`以前写的（${old.length}）`, () => keptEl(old));
    more.append(kept.btn);
    wrap.append(kept.el);
  }
  return wrap;
}

function doneStep(p: EssayPage, wrap: HTMLElement, acts: EssayActs): HTMLElement {
  const left = p.repairs.filter((x) => x === 'same').length;
  wrap.append(verdictEl(p), h('h3', !p.marks.length ? '语言上没有错。' : left ? `还有 ${left} 处没改。` : '标出来的地方都改了。'));
  if (p.marks.length) wrap.append(repairsEl(p));
  wrap.append(...p.notes.map((x) => h('div.small', x)));
  const open = left > 0 || p.said?.points?.some((x) => !x);
  wrap.append(
    h(
      'div.row.talk-go',
      nextKey('好 ↵', acts.leave),
      open ? h('button.btn', { onclick: acts.mend }, left ? '再改一次' : '补上没写到的') : '',
      !sameText(p.text, p.sent) ? h('button.btn', { onclick: acts.send }, '请 AI 再看一遍') : '',
      h('button.btn.ghost', { onclick: acts.next }, '再写一题'),
    ),
  );
  // Under the keys: a long letter would push them out of sight.
  const better = p.said?.better?.trim();
  if (better && !sameText(better, p.text)) {
    const fixes = marksOf(better, p.marks.map((m) => ({ bad: m.fix })));
    wrap.append(h('div.small.muted', p.marks.length ? 'AI 改好的全文' : '更自然的写法'), markedText(better, fixes, true));
  }
  return wrap;
}
