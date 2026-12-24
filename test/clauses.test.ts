// 1.0.115: more than one right way to write two clauses. What a teacher would accept counts, what is wrong does not.
import { describe, expect, it } from 'vitest';
import { joinedWays, otherFronts, sameWords, swapClauses, withPhrase } from '../src/core/clauses';
import { gradeNehme } from '../src/core/grading';
import { rwItemTask } from '../src/core/gram/rewrite';
import { gradeGram } from '../src/core/gram/task';
import { gradeSentence } from '../src/core/sentence';
import { gradeLink, linkWays } from '../src/core/writing';
import { REWRITES, RW_BANKS } from '../src/data/grammar/rewrites';
import { LINKS } from '../src/data/links';
import { WORDS } from '../src/data/words';

const W = (de: string) => WORDS.find((w) => w.de === de)!;

describe('从句放前面、放后面', () => {
  it('turns the two clauses round, the verb right behind the comma', () => {
    const cases: Array<[string, string | null]> = [
      ['Ich bleibe zu Hause, weil ich krank bin.', 'Weil ich krank bin, bleibe ich zu Hause.'],
      ['Wir nehmen ein Taxi, weil es regnet.', 'Weil es regnet, nehmen wir ein Taxi.'],
      ['Heute bleibe ich zu Hause, weil ich krank bin.', 'Weil ich krank bin, bleibe ich heute zu Hause.'],
      ['Ruf mich an, wenn du Zeit hast!', 'Wenn du Zeit hast, ruf mich an!'],
      ['Weil es regnet, nehmen wir ein Taxi.', 'Wir nehmen ein Taxi, weil es regnet.'],
      ['Wenn das Wetter gut ist, nehmen die Kinder das Rad.', 'Die Kinder nehmen das Rad, wenn das Wetter gut ist.'],
      ['Es ist schade, dass du gehst.', 'Dass du gehst, ist schade.'],
      // Left alone: no other order, or one that means something else.
      ['Er ist größer, als ich dachte.', null],
      ['Es war so kalt, dass der See zufror.', null],
      ['Was machst du, wenn es regnet?', null],
      ['Ich bin froh, dass du da bist.', null],
      ['Er tut, als ob er schläft.', null],
    ];
    for (const [a, b] of cases) expect([a, swapClauses(a)]).toEqual([a, b]);
  });
});

describe('连句', () => {
  const row = (de: string) => LINKS.find((r) => r.answer === de)!;
  it('takes the side clause first and leaves out what both halves share', () => {
    expect(joinedWays('Ich kaufe Äpfel.', 'Ich kaufe Bananen.', 'und')).toEqual(expect.arrayContaining(['Ich kaufe Äpfel und ich kaufe Bananen.', 'Ich kaufe Äpfel und kaufe Bananen.', 'Ich kaufe Äpfel und Bananen.']));
    expect(joinedWays('Ich habe Hunger.', 'Ich habe kein Geld.', 'aber')).toContain('Ich habe Hunger, aber kein Geld.');
    expect(joinedWays('Der Mantel ist schön.', 'Er ist zu teuer.', 'aber')).toEqual(expect.arrayContaining(['Der Mantel ist schön, aber zu teuer.', 'Der Mantel ist schön, er ist aber zu teuer.']));
    expect(gradeLink('Möchtest du einen Kaffee oder ein Wasser?', row('Möchtest du einen Kaffee oder möchtest du ein Wasser?'))).toBe(true);
    const weil = LINKS.filter((r) => r.conj === 'weil');
    expect(weil.length).toBeGreaterThan(3);
    for (const r of weil) expect([r.answer, linkWays(r).some((x) => x.startsWith('Weil '))]).toEqual([r.answer, true]);
  });
  it('still calls the wrong order wrong', () => {
    for (const r of LINKS.filter((x) => x.conj === 'weil')) {
      const [main, sub] = r.answer.replace(/\.$/, '').split(', weil ');
      expect([r.answer, gradeLink(`Weil ${sub}, ${main[0].toLowerCase()}${main.slice(1)}.`, r)]).toEqual([r.answer, false]);
      const [subj, ...rest] = sub.split(' ');
      if (rest.length > 1) expect([r.answer, gradeLink(`${main}, weil ${subj} ${rest[rest.length - 1]} ${rest.slice(0, -1).join(' ')}.`, r)]).toEqual([r.answer, false]);
    }
  });
});

describe('同一句话换个顺序', () => {
  it('another part in front, the verb still second', () => {
    expect(otherFronts('Ich gehe heute ins Kino.')).toContain('Heute gehe ich ins Kino.');
    expect(otherFronts('Heute gehe ich ins Kino.')).toContain('Ich gehe heute ins Kino.');
    expect(otherFronts('Gehst du heute ins Kino?')).toEqual([]);
  });
  it('sameWords: right orders count, wrong ones do not', () => {
    for (const x of ['Heute gehe ich ins Kino.', 'ich gehe heute ins kino', 'Ich gehe heute ins Kino']) expect([x, sameWords(x, 'Ich gehe heute ins Kino.')]).toEqual([x, true]);
    for (const x of ['Heute ich gehe ins Kino.', 'Ich heute gehe ins Kino.', 'Gehe ich heute ins Kino.', 'Ich gehe heute Kino.']) expect([x, sameWords(x, 'Ich gehe heute ins Kino.')]).toEqual([x, false]);
  });
  it('a phrase goes in front, with the verb behind it, or into the clause', () => {
    const all = withPhrase('Nach seiner Ankunft', 'Er rief sofort an.');
    expect(all).toEqual(expect.arrayContaining(['Nach seiner Ankunft rief er sofort an.', 'Er rief nach seiner Ankunft sofort an.']));
    expect(all).not.toContain('Nach seiner Ankunft er rief sofort an.');
  });
});

describe('改写题', () => {
  it('counts every right order, and only those', () => {
    const it0 = RW_BANKS.weil.items.find((x) => /, weil /.test(x.ans))!;
    const t = rwItemTask('weil', it0);
    const swapped = swapClauses(it0.ans)!;
    expect(gradeGram(t, it0.ans).ok).toBe(true);
    expect([swapped, gradeGram(t, swapped).ok]).toEqual([swapped, true]);
  });
  it('「把时间放到句首」 keeps the time in front', () => {
    for (const x of RW_BANKS.front.items) expect([x.src, gradeGram(rwItemTask('front', x), x.src).ok]).toEqual([x.src, false]);
  });
  it('every phrase of the 名词式 bank opens with its preposition and fits its main clause', () => {
    for (const r of REWRITES) {
      expect(r.ok.length).toBeGreaterThan(0);
      expect([r.b2, r.ok.flatMap((x) => withPhrase(x, r.main)).includes(r.b2)]).toEqual([r.b2, true]);
    }
  });
});

describe('槽位造句', () => {
  it('any group around the noun counts when its case is right', () => {
    const right: Array<[string, Parameters<typeof gradeSentence>[2], string]> = [
      ['Stift', 'brauche', 'Ich brauche meinen Stift.'], ['Stift', 'brauche', 'Ich brauche einen neuen Stift.'], ['Stift', 'brauche', 'Ich brauche zwei Stifte.'], ['Stift', 'suche', 'Ich suche einen Stift.'],
      ['Milch', 'moechte0', 'Ich möchte ein Glas Milch.'], ['Geld', 'brauche0', 'Ich brauche viel Geld.'], ['Schlüssel', 'woist', 'Wo ist mein Schlüssel?'], ['Buch', 'habe', 'Ich habe ein gutes Buch.'], ['Apfel', 'nehme', 'Ich nehme diesen Apfel.'],
    ];
    for (const [w, p, t] of right) expect([t, gradeSentence(t, W(w), p).ok]).toEqual([t, true]);
    const wrong: typeof right = [
      ['Stift', 'brauche', 'Ich brauche mein Stift.'], ['Stift', 'brauche', 'Ich brauche einen neue Stift.'], ['Stift', 'brauche', 'Ich brauche zwei Stift.'], ['Stift', 'suche', 'Ich suche der Stift.'],
      ['Milch', 'moechte0', 'Ich möchte eine Glas Milch.'], ['Geld', 'brauche0', 'Ich brauche ein Geld.'], ['Schlüssel', 'woist', 'Wo ist den Schlüssel?'], ['Buch', 'habe', 'Ich habe eine Buch.'],
    ];
    for (const [w, p, t] of wrong) expect([t, gradeSentence(t, W(w), p).ok]).toEqual([t, false]);
  });
  it('drinks are ordered in the singular, apples are not', () => {
    const known = [W('Bier'), W('Kaffee'), W('Apfel')];
    for (const x of ['Ich nehme zwei Bier.', 'Ich nehme zwei Biere.', 'Ich nehme zwei Kaffee.', 'Ich nehme zwei Äpfel.']) expect([x, gradeNehme(x, known).ok]).toEqual([x, true]);
    expect(gradeNehme('Ich nehme zwei Apfel.', known).ok).toBe(false);
  });
});
