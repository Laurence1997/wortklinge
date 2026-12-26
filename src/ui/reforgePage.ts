// 重铸页 (1.0.121, 游戏设计 九「重铸石」): which line of the piece → one German sentence → its new lines beside the old one, take
// one of them. The rules are core/reforge.ts; this page only leads through them. Esc goes one step back and loses nothing:
// a wrong sentence costs no stone, and lines that wait for a choice wait in the save.

import { letterHint } from '../core/dedef';
import type { Reading } from '../core/readSentence';
import { counted, gearById, lineAt, lineZh, readStone, spotsOf, stones, stoneTask, stoneWritten, strike, takeLine, waiting, type Spot, type StoneTask } from '../core/reforge';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import type { Item } from '../core/types';
import { wholeNote } from '../core/whole';
import { byPlayer, readNotes, settled, type ReadResult } from '../core/written';
import { ems, fitLine, markDiff, type DonePart } from './battleLine';
import { h, umlautButtons } from './dom';
import { logLine } from './gamelog';
import { lineEl, mineEl } from './lineEl';
import { sayButton } from './pixelIcons';
import { answerSheet, nextKey, sentenceBox, type SheetRows } from './sheet';

export interface ReforgeEnv {
  state(): GameState;
  rng: Rng;
  /** The AI reads a sentence the rules leave open. Null when it can't: the player says then. */
  read(t: StoneTask, input: string, open: Reading): Promise<ReadResult | null>;
  speak(de: string): void;
  sound: { right(): void; wrong(): void; take(): void };
  /** The save has changed. */
  changed(): void;
  draw(): void;
  /** To the character page, with this piece picked; `line`: the one that has just been changed. */
  leave(id: string, line?: Spot): void;
}

type Step = 'line' | 'write' | 'reading' | 'judge' | 'wrong' | 'pick';

export class ReforgePage {
  private id = '';
  private line: Spot | null = null;
  private task: StoneTask | null = null;
  private text = '';
  /** What the rules left open, until the AI or the player has said how it is. */
  private open: Reading | null = null;
  private busy = false;
  private read: ReadResult | null = null;
  /** When the new lines came up. */
  private since = 0;
  private of: GameState | null = null;

  constructor(private env: ReforgeEnv) {}

  /** Opens it for a piece of gear. The sentence and what was typed of it are still there from the last time. */
  start(id: string): void {
    const s = this.env.state();
    if (s !== this.of) this.task = null; // another save
    this.of = s;
    this.open = null;
    this.busy = false;
    if (this.read) this.next();
    if (!this.task) this.next();
    this.id = waiting(s)?.item ?? id;
    const all = this.spots();
    this.line = all.length === 1 ? all[0] : null;
  }

  step(): Step {
    if (waiting(this.env.state())) return 'pick';
    if (this.read) return 'wrong';
    if (this.open) return this.busy ? 'reading' : 'judge';
    return this.line === null ? 'line' : 'write';
  }

  /** The lines of the piece that can be changed. */
  private spots(): Spot[] {
    const it = gearById(this.env.state(), this.id);
    return it ? spotsOf(it) : [];
  }

  choose(line: Spot): void {
    this.line = line;
    this.env.draw();
  }

  /** The sentence is handed in; '' = 不会. */
  send(input: string): void {
    const t = this.task!;
    if (input && input.trim() === t.whole.front) return; // the given opening alone
    this.text = input;
    if (!input) return this.settle({ as: 'wrong', notes: [] });
    const r = readStone(t, input);
    if (r.read !== 'ask') return this.settle(settled(r));
    this.open = r;
    this.busy = true;
    this.env.draw();
    void this.env.read(t, input, r).then((said) => {
      if (this.open !== r) return; // gone back meanwhile
      this.busy = false;
      if (said) this.settle(said);
      else this.env.draw();
    });
  }

  /** 我的也对 / 我写错了. */
  judge(right: boolean): void {
    if (this.open) this.settle(byPlayer(this.open, right));
  }

  private settle(r: ReadResult): void {
    const s = this.env.state(), t = this.task!;
    this.open = null;
    this.busy = false;
    this.read = r;
    stoneWritten(s, t, this.text, r.as);
    const ok = !!this.line && strike(s, this.id, this.line, r.as, this.env.rng);
    (r.as === 'wrong' ? this.env.sound.wrong : this.env.sound.right)();
    this.env.changed();
    if (r.as !== 'wrong' && !ok) return this.env.leave(this.id); // the piece is gone
    this.since = Date.now();
    this.env.speak(t.whole.answer);
    this.env.draw();
  }

  /** Another sentence. */
  next(): void {
    this.read = null;
    this.task = stoneTask(this.env.state(), this.env.rng);
    this.text = this.task?.whole.front ? `${this.task.whole.front} ` : '';
  }

  /** Take new line `n`, or null: the old one stays. */
  take(n: number | null): void {
    const s = this.env.state(), w = waiting(s);
    // The second half of a double click on 「我的也对」 lands on a line nobody has read yet.
    if (!w || Date.now() - this.since < 400) return;
    if (n !== null) logLine(`重铸「${w.it.name}」：「${lineZh(w.at.kind, w.old)}」换成了「${lineZh(w.at.kind, w.options[n])}」`, 'gold');
    takeLine(s, n);
    this.read = this.task = null;
    this.env.sound.take();
    this.env.changed();
    this.env.leave(w.item, n === null ? undefined : w.at);
  }

  /** Esc. */
  back(): void {
    const at = this.step();
    this.pause();
    if (at === 'reading' || at === 'judge') return this.env.draw();
    if (at === 'write' && this.spots().length > 1) {
      this.line = null;
      return this.env.draw();
    }
    this.env.leave(this.id);
  }

  /** The page is put away. An answer of the AI that still comes finds nobody; a sentence that lay beside ours has shown it,
   *  so another one comes. */
  pause(): void {
    const shown = this.step() === 'judge';
    this.open = null;
    this.busy = false;
    if (!shown) return;
    stoneWritten(this.env.state(), this.task!, this.text, 'wrong');
    this.next();
  }

  /** A number key. */
  key(n: number): boolean {
    const at = this.step();
    const acts = at === 'line' ? this.lines().map((x) => x.go) : at === 'judge' ? [() => this.judge(true), () => this.judge(false)] : at === 'pick' ? this.picks().map((x) => x.go) : [];
    acts[n - 1]?.();
    return !!acts[n - 1];
  }

  // ---- what it shows ------------------------------------------------------------------------------------------------

  private lines(): Choice[] {
    const s = this.env.state(), it = gearById(s, this.id);
    return !it ? [] : this.spots().map((x) => ({ text: lineZh(x.kind, lineAt(it, x)!), note: capNote(s, it, x), go: () => this.choose(x) }));
  }

  private picks(): Choice[] {
    const w = waiting(this.env.state());
    if (!w) return [];
    return [
      { text: lineZh(w.at.kind, w.old), note: ['原来的，留着', capNote(this.env.state(), w.it, w.at)].filter(Boolean).join('；'), go: () => this.take(null) },
      ...w.options.map((x, i) => ({ text: lineZh(w.at.kind, x), note: '新的', go: () => this.take(i) })),
    ];
  }

  draw(): HTMLElement {
    const s = this.env.state(), at = this.step(), it = gearById(s, this.id), t = this.task;
    if (!it) return h('p', '这件装备不在了。');
    const name = h(`span.item-name.${it.quality}`, it.name);
    const left = `重铸石 ${stones(s)}`;
    if (at === 'pick') {
      const opts = this.picks(), ask = `${opts.length > 2 ? '三' : '两'}条里选一条`;
      if (!this.read || !t) return answerSheet({ at: name, sum: left, line: h('div.qs-word', ask), notes: [optionsEl(opts)], keys: [] });
      return answerSheet({ at: name, sum: left, ...this.readRows(t, this.read), notes: [h('div.qs-task.qs-ask', ask), optionsEl(opts)], keys: [] });
    }
    if (at === 'line') return answerSheet({ at: name, sum: left, line: h('div.qs-word', '换掉哪一条？'), notes: [optionsEl(this.lines())], keys: [] });
    if (!t) return h('p', '还没有能写的句子，先去打几只怪。');
    const old = this.line && lineAt(it, this.line);
    const top = { at: h('span', name, old ? `　换掉：${lineZh(this.line!.kind, old)}` : ''), sum: '写对给两条新的，有小错给一条' };
    const { conj, front } = t.whole;
    if (at === 'write') {
      const box = sentenceBox({ text: this.text, typed: (v) => (this.text = v), send: (v) => this.send(v) });
      const note = wholeNote(t.whole);
      return answerSheet({
        ...top,
        task: `看中文，${conj ? `用 ${conj} 写成一句话` : front ? `用「${front}」开头写整句` : '写整句'}`,
        line: big([{ k: 'text', s: t.whole.zh }]),
        // The word itself stands among the given ones only when it is new.
        under: [note ? h('div.bt-note2', note) : '', s.words[t.word.id] ? h('div.bt-letters', `提示 ${letterHint(t.word.de)}`) : ''],
        entry: box,
        uml: umlautButtons(box),
        keys: [h('button.btn', { onclick: () => this.send('') }, '不会'), h('button.btn.primary', { onclick: () => box.value.trim() && this.send(box.value) }, '写 ↵')],
      });
    }
    if (at === 'reading') return answerSheet({ ...top, task: '正在看你写的……', line: big([{ k: 'text', s: this.text }]), under: [t.whole.zh], keys: [] });
    if (at === 'judge')
      return answerSheet({
        ...top,
        task: '和原句不一样。意思一样、德语没错，就算对',
        line: big(markDiff(t.whole.answer, this.text).right),
        under: [t.whole.zh, h('div.bt-mine', `你写的：${this.text}`), ...this.open!.notes.map((x) => h('div.bt-why', `再看一眼：${x}`))],
        notes: [optionsEl([{ text: '我的也对', note: '照样换词条', go: () => this.judge(true) }, { text: '我写错了', note: '石头不扣，换一句再写', go: () => this.judge(false) }])],
        keys: [],
      });
    return answerSheet({ ...top, sum: left, ...this.readRows(t, this.read!), keys: [nextKey('换一句再写 ↵', () => (this.next(), this.env.draw()))] });
  }

  /** The sentence once it is read: put right, with its Chinese, what was written and why. */
  private readRows(t: StoneTask, r: ReadResult): Pick<SheetRows, 'task' | 'line' | 'under'> {
    const { answer } = t.whole, typed = this.text.trim();
    const why = readNotes(r, typed, answer).filter((x) => !x.startsWith('正确答案'));
    // A right sentence stands as it was written, ours in the notes when it is another one.
    const d = r.as === 'right' ? { right: [{ k: 'text', s: why.some((x) => x.startsWith('原句')) ? typed : answer } as DonePart], mine: [] } : markDiff(r.fix ?? answer, typed);
    return {
      task: { right: '写对了，给两条新的', near: '有小错，给一条新的', mine: '算你写对了，给两条新的', wrong: '没写对，石头不扣' }[r.as],
      line: lineEl(d.right, size(d.right), { word: t.word, done: true, whole: true, tail: sayButton(() => this.env.speak(r.fix ?? answer)) }),
      under: [t.whole.zh, typed ? (d.mine.length ? mineEl(d.mine) : '') : h('div.bt-mine', '你没写'), ...why.map((x) => h('div.bt-why', x))],
    };
  }
}

interface Choice {
  text: string;
  note: string;
  go: () => void;
}

/** A percentage past its cap says how much of it counts. */
function capNote(s: GameState, it: Item, at: Spot): string {
  if (at.kind !== 'aff') return '';
  const n = counted(s, it, at.i), full = it.affixes[at.i].value;
  return n >= full ? '' : n > 0 ? `到上限了，只算 ${Math.round(n * 100)}%` : '到上限了，没有用';
}

const optionsEl = (list: Choice[]): HTMLElement =>
  h('div.bt-opts.long', ...list.map((o, i) => h('button.bt-opt', { type: 'button', onclick: o.go }, h('kbd', String(i + 1)), h('span', o.text), o.note ? h('small.whole', o.note) : '')));

const size = (parts: DonePart[]): number => Math.min(36, fitLine(ems(parts.map((p) => p.s).join('')) + 2, 0, 870, 96));
const big = (parts: DonePart[]): HTMLElement => lineEl(parts, size(parts));
