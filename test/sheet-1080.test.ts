// 界面减法版 (1.0.108): the answer pages outside fights (篝火复习, 考官筛选, 入学测试) share the fights' paper (src/ui/sheet.ts).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Question } from '../src/core/combat';
import { WORDS } from '../src/data/words';

/** A stand-in for the page: enough to build elements, read their text and press a key in them. */
class Fake {
  children: Array<Fake | string> = [];
  className = '';
  id = '';
  value = '';
  style: Record<string, string> = {};
  on: Record<string, Array<(e: unknown) => void>> = {};
  classList = { add: (c: string) => void (this.className += ` ${c}`) };
  constructor(public tag = 'div') {}
  append(...c: Array<Fake | string>) { this.children.push(...c); }
  addEventListener(k: string, f: (e: unknown) => void) { (this.on[k] ??= []).push(f); }
  setAttribute(k: string, v: string) { if (k === 'placeholder') this.style.placeholder = v; }
  click() { this.fire('click'); }
  fire(k: string, e: Record<string, unknown> = {}) { for (const f of this.on[k] ?? []) f({ preventDefault() {}, stopPropagation() {}, ...e }); }
  get text(): string { return this.children.map((c) => (typeof c === 'string' ? c : c.text)).join(''); }
  find(cls: string): Fake[] {
    const here = this.className.split(' ').includes(cls) ? [this as Fake] : [];
    return [...here, ...this.children.flatMap((c) => (typeof c === 'string' ? [] : c.find(cls)))];
  }
}

let S: typeof import('../src/ui/sheet');
beforeAll(async () => {
  vi.stubGlobal('document', { createElement: (t: string) => new Fake(t) });
  vi.stubGlobal('Node', Fake);
  S = await import('../src/ui/sheet');
}, 30_000);

const as = (x: unknown) => x as Fake;
const cloze = { type: 'cloze', prompt: '复习：打出空里的词 · 现在电很贵。', focus: '___ ist heute teuer.', answer: 'Der Strom', full: 'Der Strom ist heute teuer.', clozeZh: '现在电很贵。', withArticle: true } as Question;
const strom = WORDS.find((w) => w.de === 'Strom')!;

describe('答题页', () => {
  it('句子题直接在空里打字，中文在句子下面，说明不重复「复习」', () => {
    const r = S.askRows(cloze, () => undefined);
    expect(as(r.line).find('gap')).toHaveLength(1);
    expect(as(r.line).find('gap')[0]).toBe(as(r.box));
    expect(r.entry).toBeUndefined();
    expect(r.under![0]).toBe('现在电很贵。');
    expect(r.task).toBe('打出空里的词');
  });

  it('空着按 Enter 不交；按住 Enter 只交一次', () => {
    const sent: string[] = [];
    const box = as(S.answerBox({ send: (v) => sent.push(v) }));
    box.fire('keydown', { key: 'Enter' });
    expect(sent).toEqual([]);
    box.value = 'der Strom';
    box.fire('keydown', { key: 'Enter' });
    box.fire('keydown', { key: 'Enter', repeat: true });
    expect(sent).toEqual(['der Strom']);
  });

  it('答错后句子还在，空里是正确的词，你写的在下面', () => {
    const r = S.doneRows(cloze, false, 'das Strom', 'Der Strom', strom);
    expect(as(r.line).text).toBe('Der Strom ist heute teuer.');
    expect(as(r.line).find('p-fix').map((x) => x.text)).toEqual(['Der']);
    expect(as(r.line).find('g-m').map((x) => x.text).join('')).toContain('Strom');
    expect(r.under).toContain('现在电很贵。');
    expect(as(r.notes![0]).text).toBe('你写的：das Strom');
  });

  it('题目上不给冠词颜色', () => {
    const r = S.askRows(cloze, () => undefined);
    for (const g of ['g-m', 'g-f', 'g-n', 'g-pl']) expect(as(r.line).find(g)).toHaveLength(0);
  });

  it('看中文写词：正确写法带冠词颜色，没写就说没写', () => {
    const a = S.wordAnswer(strom, 'die Strom');
    expect(as(a.entry).text).toBe('der Strom');
    expect(as(a.entry).find('p-fix').map((x) => x.text)).toEqual(['der']);
    expect(as(a.entry).find('g-m').length).toBeGreaterThan(0);
    expect(as(a.mine).text).toBe('你写的：die Strom');
    expect(as(S.wordAnswer(strom, '').mine).text).toBe('你没写');
  });

  it('「下一个」：Enter 走一次，按住不连走', () => {
    let n = 0;
    const b = as(S.nextKey('下一个 ↵', () => n++));
    b.fire('keydown', { key: 'Enter' });
    b.fire('keydown', { key: 'Enter', repeat: true });
    expect(n).toBe(1);
  });

  it('每一行都有自己的位置：上一题那行空着也占着', () => {
    const el = as(S.answerSheet({ at: '第 1 / 10 题', line: 'x', keys: [] }));
    expect(el.find('qs-last')).toHaveLength(1);
    expect(el.find('qs-keys')).toHaveLength(1);
    expect(el.find('qs-bar')).toHaveLength(0);
  });

  it('答题前后句子占一样多的行，下面的字不跳', () => {
    // With the blank the sentence fits one row at 36 px; whole, with the loudspeaker, it needs two at 36 and 32, one at 29.
    const q = { type: 'cloze', prompt: '复习：打出空里的词 · 您今天来办什么事？', focus: 'Mit ___ kommen Sie heute zu uns?', answer: 'welchem Anliegen', full: 'Mit welchem Anliegen kommen Sie heute zu uns?', clozeZh: '您今天来办什么事？' } as unknown as Question;
    expect(S.rowsOf('Mit \u0001 kommen Sie heute zu uns?', 36, 248)).toBe(1);
    expect([36, 32, 29].map((s) => S.rowsOf('Mit welchem Anliegen kommen Sie heute zu uns?\u0001', s, 48))).toEqual([2, 2, 1]);
    const size = (x: unknown) => as(x).style.fontSize;
    expect(size(S.askRows(q, () => undefined).line)).toBe('29px');
    expect(size(S.doneRows(q, false, 'xyz', 'welchem Anliegen', undefined).line)).toBe('29px');
  });

  it('喇叭跟最后一个词在一起，不单独占一行', () => {
    const say = new Fake('button');
    const line = as(S.doneRows(cloze, false, 'die Strom', 'Der Strom', strom, say as unknown as HTMLElement).line);
    expect(line.find('keep')[0].children).toEqual(['\u2060', say]);
  });

  it('两个空写在下面一个框里，「看中文」跟在字母提示后面', () => {
    const q = { type: 'cloze', prompt: '复习：打出两个空里的词（空格隔开） · 释义：in einer Reihe warten', focus: 'Wir ___ schon lange ___.', answer: 'stehen … an', full: 'Wir stehen schon lange an.', defDe: 'in einer Reihe warten', defHint: '原形 a _ _ _ _ _ _ _（8 个字母）', zhHidden: '我们排了很久。' } as unknown as Question;
    const zh = new Fake('button');
    const r = S.askRows(q, () => undefined, zh as unknown as HTMLElement);
    expect(as(r.entry)).toBe(as(r.box));
    expect(as(r.box).className).toContain('two');
    const row = r.under!.filter(Boolean).map(as).find((x) => typeof x !== 'string' && x.className.includes('bt-letters'))!;
    expect(row.children.some((c) => typeof c !== 'string' && c.children.includes(zh))).toBe(true);
  });
});
