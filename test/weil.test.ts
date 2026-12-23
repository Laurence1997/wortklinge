// 1.0.110: the clauses the game builds itself — 结构魔 (weil …) and 转述怪 (Er sagt, er …). Lucas 2026-12-23
// 「还有什么需要更改的吗？」: German that the player learns from must be right, also where no one wrote it down.
import { describe, expect, it } from 'vitest';
import { CONJ } from '../src/data/verbs';
import { WORDS, WORD_BY_ID } from '../src/data/words';
import { STRUCT, structTasks } from '../src/core/combat';
import { reportTasks } from '../src/core/b2mons';
import { praetForms } from '../src/core/gram/praet';
import { gradeGram } from '../src/core/gram/task';
import { weilClause, weilOf } from '../src/core/gram/weil';
import { askLine, doneLine } from '../src/ui/battleLine';

const verbs = WORDS.filter((w) => w.pos === 'v');

describe('weil 从句：动词放句末', () => {
  it.each([
    ['Ich muss heute arbeiten.', 'weil ich heute arbeiten muss'],
    ['Er hat zwei Karten gewonnen.', 'weil er zwei Karten gewonnen hat'],
    ['Wir würden gern länger bleiben.', 'weil wir gern länger bleiben würden'],
    ['Sie legte die Zeitung auf den Tisch.', 'weil sie die Zeitung auf den Tisch legte'],
    ['Man kann hier nicht baden.', 'weil man hier nicht baden kann'],
  ])('%s', (de, want) => expect(weilClause(de)).toBe(want));

  it.each([
    ['Ich stehe um sieben Uhr auf.', 'weil ich um sieben Uhr aufstehe'],
    ['Ich komme gleich zurück.', 'weil ich gleich zurückkomme'],
    ['Sie nickte ihm leicht zu.', 'weil sie ihm leicht zunickte'],
    ['Er blickte finster drein.', 'weil er finster dreinblickte'],
    ['Er schleppte die Kiste die Treppe hoch.', 'weil er die Kiste die Treppe hochschleppte'],
    // two words in the infinitive stay two words
    ['Ich gehe am Abend spazieren.', 'weil ich am Abend spazieren gehe'],
  ])('可分动词合起来：%s', (de, want) => expect(weilClause(de)).toBe(want));

  it('句末的小词不一定是前缀', () => {
    expect(weilClause('Wir bezahlen zusammen.')).toBe('weil wir zusammen bezahlen');
    expect(weilClause('Ich rechne die Kosten zusammen.')).toBe('weil ich die Kosten zusammenrechne');
    expect(weilClause('Ich bin um acht zurück.')).toBe('weil ich um acht zurück bin');
  });

  it('情态动词 + weg / los：连写，分开写也算对', () => {
    const r = weilOf('Ich muss jetzt weg.');
    expect(r).toEqual({ ok: 'weil ich jetzt wegmuss', alts: ['weil ich jetzt weg muss'] });
  });

  it('「您」保留大写 Sie', () => {
    expect(weilClause('Sie müssen sich mehr schonen.', '您得多保重。')).toBe('weil Sie sich mehr schonen müssen');
    expect(weilClause('Sie müssen sich mehr schonen.', '他们得多保重。')).toBe('weil sie sich mehr schonen müssen');
  });

  it.each([
    ['两个动词', 'Wir preisen und ehren kluge Redner.', 'coord'],
    ['两个动词', 'Ich blieb zu Hause und las ein Buch.', 'coord'],
    ['als / wie 比较', 'Er läuft schneller als ich.', 'compare'],
    ['zu + 不定式', 'Er versucht zu schlafen.', 'zu'],
    ['zu + 不定式', 'Wir haben keinen Grund uns zu schämen.', 'zu'],
    ['haben + 两个不定式', 'Ich habe mein Auto reparieren lassen.', 'ersatz'],
    ['占位的 es', 'Es kommt noch jemand.', 'es'],
    ['真主语是复数', 'Es kamen viele Leute.', 'subject'],
    ['不是主语开头', 'Heute trinke ich Kaffee.', 'shape'],
    ['问句', 'Trinkst du Kaffee?', 'shape'],
  ])('只挪一个动词讲不通的不出（%s）：%s', (_, de, skip) => expect(weilOf(de)).toEqual({ skip }));

  it('真的 es 主语照样出', () => {
    expect(weilClause('Es regnet schon den ganzen Tag.')).toBe('weil es schon den ganzen Tag regnet');
    expect(weilClause('Es schmeckt mir.')).toBe('weil es mir schmeckt');
  });
});

describe('结构魔', () => {
  const tasks = verbs.flatMap((w) => structTasks(w));

  it('回答「Warum?」，写哪种都算对', () => {
    expect(STRUCT.from).toBe(81);
    expect(tasks.length).toBeGreaterThan(1500);
    for (const t of tasks) {
      expect(t.answer, t.full).toMatch(/^Weil (ich|du|er|sie|Sie|es|wir|ihr|man) .+[a-zäöüß]$/);
      expect(t.full).toBe(`Warum? – ${t.answer}.`);
      for (const x of [t.answer, t.answer.toLowerCase(), t.full!, `Warum? ${t.answer}`]) expect(gradeGram(t, x).ok, x).toBe(true);
    }
  });

  it('同一句里不会丢词也不会多词', () => {
    const bare = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '').split('').sort().join('');
    for (const t of tasks) {
      const src = /\n(.*)（/.exec(t.focus)![1];
      expect(bare(t.answer.replace(/^Weil /, '')), t.answer).toBe(bare(src));
    }
  });

  it('纸上是「Warum? – ___」，原句在下面', () => {
    const t = structTasks(WORDS.find((w) => w.de === 'gehen' && w.pos === 'v')!)[0];
    const q = { type: 'grammar', gram: t, prompt: t.prompt, focus: t.focus, answer: t.answer } as never;
    const ask = askLine(q);
    expect(ask.parts.map((p) => p.k)).toEqual(['text', 'gap']);
    expect(ask.parts[0].s).toBe('Warum? – ');
    expect(ask.under[0]).toContain(t.zh!);
    expect(doneLine(q, ask, true, [t.answer.toLowerCase()], t.answer).parts.map((p) => p.s).join('')).toBe(`Warum? – ${t.answer}`);
  });
});

describe('转述怪', () => {
  const tasks = verbs.flatMap((w) => reportTasks(w));
  const verbOf = (t: { answer: string }) => t.answer.split(' ')[3];

  it('只收现在时：过去式没有这种转述', () => {
    expect(tasks.length).toBeGreaterThan(300);
    const present = new Set(Object.values(CONJ).flatMap((c) => [c.forms.ich, ...(c.alt?.ich ?? [])]).map((f) => f.split(' ')[0]));
    const onlyPast = new Set(Object.keys(CONJ).flatMap((v) => praetForms(v, 'ich')).map((f) => f.split(' ')[0]).filter((f) => !present.has(f)));
    expect(onlyPast.has('eilte') && onlyPast.has('wollte')).toBe(true);
    const past = tasks.filter((t) => onlyPast.has(/„Ich (\S+?)[ .!“]/.exec(t.focus)![1]));
    expect(past.map((t) => t.focus)).toEqual([]);
    expect(reportTasks(WORDS.find((w) => w.de === 'eilen')!).map((t) => t.answer)).toEqual([]);
  });

  it('möchte、würde、hätte 不变，理由也这么说', () => {
    const m = tasks.filter((t) => /„Ich (möchte|würde|hätte|könnte) /.test(t.focus));
    expect(m.length).toBeGreaterThan(30);
    for (const t of m) {
      expect(verbOf(t)).toBe(/„Ich (\S+) /.exec(t.focus)![1]);
      expect(t.rule).toContain('本来就是虚拟式');
      expect(t.prompt).not.toContain('第一虚拟式');
    }
  });

  it('其余的动词是第一虚拟式', () => {
    const irregular: Record<string, string> = { bin: 'sei', kann: 'könne', muss: 'müsse', will: 'wolle', darf: 'dürfe', soll: 'solle', mag: 'möge', weiß: 'wisse' };
    const ich = new Set(Object.values(CONJ).flatMap((c) => [c.forms.ich, ...(c.alt?.ich ?? [])]).map((f) => f.split(' ')[0]));
    for (const t of tasks.filter((x) => !x.rule.includes('本来就是虚拟式'))) {
      const v = /„Ich (\S+?)[ .!“]/.exec(t.focus)![1];
      expect(verbOf(t).replace(/\.$/, ''), t.answer).toBe(irregular[v] ?? v);
      expect(irregular[v] !== undefined || ich.has(v), t.answer).toBe(true);
    }
  });

  it('后半句的动词也要变的不出；Ich heiße Anna 由 sie 转述', () => {
    for (const t of tasks) expect(t.answer).not.toMatch(/ und (bin|habe ich|musste|war|ging)\b/);
    expect(reportTasks(WORD_BY_ID.heissen).map((t) => t.answer)).toContain('Sie sagt, sie heiße Anna.');
  });
});
