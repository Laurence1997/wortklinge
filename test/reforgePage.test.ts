// 重铸页 (游戏设计 九「重铸石」, 1.0.121): which line → one sentence → its new lines beside the old one. What each step shows, where
// Esc goes, and that nothing on the way loses a stone, a sentence or a line.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeItem } from '../src/core/loot';
import { stones, waiting, type Spot, type StoneTask } from '../src/core/reforge';
import { makeRng } from '../src/core/rng';
import { newGame, type GameState } from '../src/core/state';
import type { Affix, AffixKey, Item } from '../src/core/types';
import type { ReadResult } from '../src/core/written';
import { WORDS } from '../src/data/words';
import { aiGrade } from '../src/net/aiTutor';
import type { ReforgePage } from '../src/ui/reforgePage';

const sent = vi.hoisted(() => [] as Array<Record<string, unknown>>);
vi.mock('../src/net/cloud', () => ({
  outOfReach: async () => false,
  sb: { functions: { invoke: async (_: string, o: { body: Record<string, unknown> }) => (sent.push(o.body), { data: { ok: true, step: 'ai', errors: [], better: '' } }) } },
}));

/** A stand-in for the page: enough to build elements, read their text and press them. */
class Fake {
  children: Array<Fake | string> = [];
  className = '';
  id = '';
  value = '';
  title = '';
  width = 0;
  height = 0;
  style: Record<string, string> = {};
  on: Record<string, Array<(e: unknown) => void>> = {};
  classList = { add: (c: string) => void (this.className += ` ${c}`) };
  constructor(public tag = 'div') {}
  append(...c: Array<Fake | string>) { this.children.push(...c); }
  addEventListener(k: string, f: (e: unknown) => void) { (this.on[k] ??= []).push(f); }
  setAttribute() { /* not looked at */ }
  getContext() { return null; }
  toDataURL() { return ''; }
  fire(k: string, e: Record<string, unknown> = {}) { for (const f of this.on[k] ?? []) f({ preventDefault() {}, stopPropagation() {}, ...e }); }
  get text(): string { return this.children.map((c) => (typeof c === 'string' ? c : c.text)).join(''); }
  all(): Fake[] { return [this, ...this.children.flatMap((c) => (typeof c === 'string' ? [] : c.all()))]; }
  find(cls: string): Fake[] { return this.all().filter((x) => x.className.split(' ').includes(cls)); }
}

let Page: typeof import('../src/ui/reforgePage').ReforgePage;
beforeAll(async () => {
  vi.stubGlobal('document', { createElement: (t: string) => new Fake(t), getElementById: () => null, documentElement: new Fake() });
  vi.stubGlobal('window', { setTimeout: () => 0, addEventListener: () => {} });
  vi.stubGlobal('Node', Fake);
  Page = (await import('../src/ui/reforgePage')).ReforgePage;
}, 30_000);

const line = (key: AffixKey, value: number): Affix => ({ key, value });
const piece = (id: string, affixes: Affix[]): Item => ({ ...makeItem(makeRng(1), 20, 'purple', 'pen'), id, name: `Stift ${id}`, affixes, fx: undefined, lines: undefined });
/** A sentence in German that has nothing to do with the task: the rules can't tell. */
const OTHER = 'Wir essen heute Abend zusammen in der Küche.';

let s: GameState, now: number, page: ReforgePage;
let left: Array<[string, Spot | undefined]>, asked: Array<(r: ReadResult | null) => void>;
const task = () => (page as unknown as { task: StoneTask }).task;
const see = () => page.draw() as unknown as Fake;
const said = () => see().text;
const box = () => see().find('duel').find((x) => x.tag === 'textarea')!;
/** The AI answers, and what waits for that runs. */
const says = async (r: ReadResult | null) => (asked.shift()!(r), await Promise.resolve(), await Promise.resolve());

beforeEach(() => {
  now = 1_800_000_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  s = newGame('T', 'student', now);
  s.level = 20;
  WORDS.filter((w) => w.lvl <= 20).forEach((w, i) => (s.words[w.id] = { stage: 3, due: now - 1e9 + i, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never));
  s.equipped.pen = piece('worn', [line('dmg', 0.1), line('dropRate', 0.08)]);
  s.bag = [piece('bagged', [line('hp', 0.05)])];
  s.forge = { stones: 3 };
  left = [];
  asked = [];
  page = new Page({
    state: () => s,
    rng: makeRng(11),
    read: () => new Promise((r) => asked.push(r)),
    speak: () => {},
    sound: { right: () => {}, wrong: () => {}, take: () => {} },
    changed: () => {},
    draw: () => {},
    leave: (id, n) => left.push([id, n]),
  });
});
/** Up to the sentence for one line of the worn piece. */
const toSentence = (n = 2) => (page.start('worn'), expect(page.key(n)).toBe(true), expect(page.step()).toBe('write'));

describe('选哪一条', () => {
  it('有几条就先选；只有一条的直接写', () => {
    page.start('worn');
    expect(page.step()).toBe('line');
    expect(said()).toContain('换掉哪一条？');
    expect(see().find('bt-opt').map((x) => x.text)).toEqual(['1伤害 +10%', '2掉宝率 +8%']);
    expect(page.key(3)).toBe(false);
    page.key(2);
    expect(said()).toContain('换掉：掉宝率 +8%');
    page.start('bagged');
    expect(page.step()).toBe('write');
  });

  it('Esc 一步一步退，写了一半的句子还在', () => {
    toSentence();
    const t = task(), b = box();
    b.value = 'Ich habe';
    b.fire('input');
    page.back();
    expect(page.step()).toBe('line');
    page.back();
    expect(left).toEqual([['worn', undefined]]);
    toSentence(1);
    expect(task()).toBe(t);
    expect(box().value).toBe('Ich habe');
    // One line: straight out.
    page.start('bagged');
    page.back();
    expect(left).toHaveLength(2);
  });
});

describe('写一句', () => {
  it('只给中文和提示，不露原句', () => {
    toSentence();
    const { zh, answer } = task().whole;
    expect(said()).toContain(zh);
    expect(said()).not.toContain(answer);
  });

  it('写对：旧的一条加两条新的，选了只换那一条', () => {
    toSentence();
    page.send(task().whole.answer);
    expect(page.step()).toBe('pick');
    expect(stones(s)).toBe(2);
    expect(said()).toContain('写对了，给两条新的');
    const opts = see().find('bt-opt').map((x) => x.text);
    expect(opts).toHaveLength(3);
    expect(opts[0]).toBe('1掉宝率 +8%原来的，留着');
    const pick = waiting(s)!.options[1];
    now += 1000;
    page.key(3);
    expect(s.equipped.pen!.affixes).toEqual([line('dmg', 0.1), pick]);
    expect(left).toEqual([['worn', { kind: 'aff', i: 1 }]]);
    expect(waiting(s)).toBeNull();
  });

  it('有小错：只有一条新的，写出哪里错；留着原来的就什么都不变', () => {
    toSentence();
    const { answer } = task().whole, long = answer.split(' ').reduce((a, x) => (x.length > a.length ? x : a));
    page.send(answer.replace(long, long.slice(0, 2) + long.slice(3)));
    expect(said()).toContain('有小错，给一条新的');
    expect(said()).toContain('你写的：');
    expect(see().find('bt-opt')).toHaveLength(2);
    now += 1000;
    page.key(1);
    expect(s.equipped.pen!.affixes).toEqual([line('dmg', 0.1), line('dropRate', 0.08)]);
    expect(left).toEqual([['worn', undefined]]);
    expect(stones(s)).toBe(2);
  });

  it('不会、写错：告诉原句，石头不扣，换另一句', () => {
    toSentence();
    const first = task();
    page.send('');
    expect(page.step()).toBe('wrong');
    expect(said()).toContain('没写对，石头不扣');
    expect(said()).toContain('你没写');
    expect(said()).toContain(first.whole.answer);
    expect(stones(s)).toBe(3);
    page.next();
    expect(page.step()).toBe('write');
    expect(task().word.id).not.toBe(first.word.id);
    // Leaving on the right sentence brings another one as well.
    page.send('');
    const second = task();
    page.back();
    expect(left).toHaveLength(1);
    toSentence();
    expect([first.word.id, second.word.id]).not.toContain(task().word.id);
  });

  it('给了开头：先替你写好，光交开头不算交', () => {
    toSentence();
    const t = task();
    t.whole.front = 'Heute Abend';
    page.send('Heute Abend ');
    expect(page.step()).toBe('write');
    expect(stones(s)).toBe(3);
  });

  it('换了存档，不接着写别人的句子', () => {
    toSentence();
    const t = task();
    s = structuredClone(s);
    page.start('worn');
    expect(task()).not.toBe(t);
  });
});

describe('规则判不准的句子', () => {
  it('AI 说了算；说对给两条', async () => {
    toSentence();
    page.send(OTHER);
    expect(page.step()).toBe('reading');
    expect(said()).toContain('正在看你写的');
    expect(said()).not.toContain(task().whole.answer);
    await says({ as: 'right', notes: [] });
    expect(page.step()).toBe('pick');
    expect(waiting(s)!.options).toHaveLength(2);
    expect(said()).toContain(`原句：${task().whole.answer}`);
  });

  it('等的时候 Esc：句子还在，晚到的回答不算', async () => {
    toSentence();
    page.send(OTHER);
    page.back();
    expect(page.step()).toBe('write');
    expect(box().value).toBe(OTHER);
    await says({ as: 'right', notes: [] });
    expect(page.step()).toBe('write');
    expect(stones(s)).toBe(3);
  });

  it('没有 AI 就自己判：我的也对给两条，但不算复习', async () => {
    toSentence();
    page.send(OTHER);
    await says(null);
    expect(page.step()).toBe('judge');
    expect(said()).toContain(task().whole.answer);
    expect(see().find('bt-opt').map((x) => x.text)).toEqual(['1我的也对照样换词条', '2我写错了石头不扣，换一句再写']);
    const before = JSON.stringify(s.words);
    page.key(1);
    expect(page.step()).toBe('pick');
    expect(waiting(s)!.options).toHaveLength(2);
    expect(JSON.stringify(s.words)).toBe(before);
  });

  it('自己说写错了：石头不扣', async () => {
    toSentence();
    page.send(OTHER);
    await says(null);
    page.key(2);
    expect(page.step()).toBe('wrong');
    expect(stones(s)).toBe(3);
  });

  it('原句已经给你看过，Esc 回去就换一句', async () => {
    toSentence();
    const t = task();
    page.send(OTHER);
    await says(null);
    page.back();
    expect(page.step()).toBe('write');
    expect(task().word.id).not.toBe(t.word.id);
    expect(box().value).toBe('');
    // The same when the page is put away.
    const u = task();
    page.send(OTHER);
    await says(null);
    page.pause();
    toSentence();
    expect([t.word.id, u.word.id]).not.toContain(task().word.id);
  });
});

describe('问 AI', () => {
  const [schluessel, wohnung] = ['Schlüssel', 'Wohnung'].map((de) => WORDS.find((w) => w.de === de)!);

  it('不要求用上哪个词（说法不同也对），只把句子里认得的词改成标准写法', async () => {
    await aiGrade('Ich brauche den Schluessel.', [schluessel, wohnung], 'x', 20);
    expect(sent[sent.length - 1]).toMatchObject({ mode: 'grade', sentence: 'Ich brauche den Schlüssel.', forms: [] });
    // One word, as in a fight, is still asked for.
    await aiGrade('Ich brauche den Schluessel.', schluessel, 'x', 20);
    expect(sent[sent.length - 1].forms).toContain('Schlüssel');
  });
});

describe('选新词缀', () => {
  it('双击「我的也对」不会顺手选掉一条', async () => {
    toSentence();
    page.send(OTHER);
    await says(null);
    page.key(1);
    now += 150;
    page.key(1);
    expect(page.step()).toBe('pick');
    now += 400;
    page.key(1);
    expect(left).toEqual([['worn', undefined]]);
  });

  it('没选就走：下次一打开就是这几条，别的装备也得等', () => {
    toSentence();
    page.send(task().whole.answer);
    const opts = structuredClone(waiting(s)!.options);
    page.back();
    expect(left).toEqual([['worn', undefined]]);
    page.start('bagged');
    expect(page.step()).toBe('pick');
    expect(said()).toContain('Stift worn');
    expect(said()).toContain('三条里选一条');
    expect(waiting(s)!.options).toEqual(opts);
    expect(stones(s)).toBe(2);
    now += 1000;
    page.key(2);
    expect(s.equipped.pen!.affixes[1]).toEqual(opts[0]);
    expect(left[1]).toEqual(['worn', { kind: 'aff', i: 1 }]);
  });

  it('到上限的那条写明只算多少', () => {
    s.equipped.coat = { ...piece('coat', [line('dmg', 0.25)]), slot: 'coat' };
    page.start('worn');
    expect(see().find('bt-opt')[0].text).toBe('1伤害 +10%到上限了，只算 5%');
    page.key(1);
    page.send(task().whole.answer);
    expect(see().find('bt-opt')[0].text).toBe('1伤害 +10%原来的，留着；到上限了，只算 5%');
  });
});
