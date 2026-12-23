// 词族秘境 「这两句该用哪个」 (1.0.110): never a question where both orders are right German.
import { describe, expect, it } from 'vitest';
import { WORDS, WORD_BY_ID } from '../src/data/words';
import { contrastPair, formIn, orderBy, type Slot } from '../src/core/gram/contrast';
import { contrastTask, relFloors, relGroups } from '../src/core/gram/dungeons';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { askLine, doneLine } from '../src/ui/battleLine';

const byDe = (de: string) => WORDS.find((w) => w.de === de)!;
const slot = (line: string, zh = ''): Slot => {
  const m = /^(.*)\{(.+)\}(.*)$/.exec(line)!;
  return { before: m[1], blank: m[2], after: m[3], zh };
};
const by = (w: string, a: Slot, o: string, b: Slot) => orderBy(byDe(w), a, byDe(o), b);

describe('两句只有一种填法', () => {
  it('冠词和格能定顺序', () => {
    expect(by('Müll', slot('Bring bitte {den Müll} raus.'), 'Abfall', slot('Das gehört in {den Abfall}.'))).toBeNull();
    expect(by('Schrank', slot('Im {Schrank} hängen Jacken.'), 'Kühlschrank', slot('{Der Kühlschrank} steht offen.'))).toBe('form');
    expect(by('Müll', slot('Bring bitte {den Müll} raus.'), 'Abfall', slot('Was machen wir mit {dem Abfall}?'))).toBe('form');
    // das Gelände / das Areal: subject here, object there — neuter looks the same in both
    expect(by('Gelände', slot('{Das Gelände} ist groß.'), 'Areal', slot('Wir betreten {das Areal}.'))).toBeNull();
  });

  it('动词的形式能定顺序', () => {
    expect(by('bekommen', slot('Ich habe einen Brief {bekommen}.'), 'erhalten', slot('Ich habe einen Anruf {erhalten}.'))).toBeNull();
    expect(by('bekommen', slot('Er {bekommt} einen Brief.'), 'erhalten', slot('Ich {erhalte} einen Anruf.'))).toBe('form');
  });

  it('两句都通的时候，看中文能不能定', () => {
    const late = slot('Er ist immer {unpünktlich}.', '他总是不准时。'), early = slot('Der Zug ist {pünktlich}.', '火车很准时。');
    expect(by('unpünktlich', late, 'pünktlich', early)).toBe('zh');
    // the Chinese says neither
    expect(by('schön', slot('Wir hatten einen {schönen} Abend.', '我们度过了一个愉快的夜晚。'), 'wunderschön', slot('Das war ein {wunderschönen} Tag.', '那天过得真好。'))).toBeNull();
  });

  it('近义层只靠形式定（aber / jedoch 的中文不同，两句却都能换）', () => {
    const rng = makeRng(3);
    expect(contrastPair('syn', byDe('aber'), [byDe('jedoch').id], rng)).toBeNull();
    // two things all the same
    expect(contrastPair('syn', byDe('kennen'), [byDe('wissen').id], rng)).not.toBeNull();
  });

  it('大小写不泄露答案', () => {
    const w = byDe('Müll');
    const start = slot('{Der Müll} stinkt.'), mid = slot('Ich trenne {den Müll}.');
    expect(formIn(w, start, start)).toBe('Der Müll');
    expect(formIn(w, start, mid)).toBe('der Müll');
    expect(formIn(w, mid, start)).toBe('Den Müll');
    expect(formIn(w, slot('Im {Müll} liegt ein Brief.'), mid)).toBe('Müll');
  });
});

describe('秘境里的题', () => {
  const s = newGame('T', 'student');
  s.level = 100;
  for (const w of WORDS) s.words[w.id] = { stage: 3 } as never;

  it('每一层都有题，答案在选项里，两个选项都写成那个位置该有的大小写', () => {
    const rng = makeRng(8);
    const count = { root: 0, syn: 0, look: 0 };
    for (const g of relGroups()) {
      for (const id of g.ids) {
        const t = contrastTask(s, WORD_BY_ID[id], `${g.kind}:${g.base}`, rng);
        if (!t) continue;
        count[g.kind]++;
        expect(t.options).toHaveLength(2);
        expect(t.options).toContain(t.answer);
        const [one, two] = t.focus.split('\n');
        const cap = (line: string, form: string) => !/^[①②] (.*[.!?„"] ?)?_{3}/.test(line) || /^[A-ZÄÖÜ0-9]/.test(form);
        for (const o of t.options!) {
          const m = /^① (.+) · ② (.+)$/.exec(o)!;
          expect(cap(one, m[1]) && cap(two, m[2]), `${t.focus} ${o}`).toBe(true);
        }
      }
    }
    expect(count.root).toBeGreaterThan(2500);
    expect(count.syn).toBeGreaterThan(5000);
    expect(count.look).toBeGreaterThan(1500);
  });

  it('没有题可出的层不列出来', () => {
    const f = relFloors(s);
    expect(f).toHaveLength(15);
    const only = newGame('T', 'student');
    only.level = 100;
    for (const de of ['aber', 'jedoch']) only.words[byDe(de).id] = { stage: 3 } as never;
    expect(relFloors(only)).toEqual([]);
  });

  it('纸上两句都是大字，答完各填各的', () => {
    const t = contrastTask(s, byDe('liegen'), relGroups().filter((g) => g.kind === 'look' && g.ids.includes(byDe('legen').id) && g.ids.includes(byDe('liegen').id)).map((g) => `look:${g.base}`)[0], makeRng(2))!;
    const q = { type: 'grammar', gram: t, prompt: t.prompt, focus: t.focus, options: t.options, answer: t.answer } as never;
    const ask = askLine(q);
    expect(ask.gaps).toBe(2);
    expect(ask.under).toHaveLength(1);
    expect(ask.under[0]).toMatch(/^① .+　② .+$/);
    const m = /^① (.+) · ② (.+)$/.exec(t.answer)!;
    const done = doneLine(q, ask, true, [t.answer], t.answer).parts;
    expect(done.filter((p) => p.k === 'ok').map((p) => p.s)).toEqual([m[1], m[2]]);
    expect(done.map((p) => p.s).join('').replace(/[①②] /g, '').replace('\n', ' ')).toBe(t.full);
  });
});
