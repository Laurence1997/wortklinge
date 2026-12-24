import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { daWoAll } from '../src/core/gram/basics';
import { allLineTasks, LINE_TEXT } from '../src/core/gram/lines';
import { lineMoreTaskOn } from '../src/core/gram/gaps';
import { NICHT_WRITE_LV, nichtAll, nichtHandAll, nichtPlaces } from '../src/core/gram/nicht';
import { pastIn, praetAll } from '../src/core/gram/praetIn';
import { impAll, requestIn } from '../src/core/gram/impIn';
import { gramTaskOf } from '../src/core/gram/hook';
import { gradeGram } from '../src/core/gram/task';
import { NICHT_ITEMS } from '../src/data/grammar/nicht';
import { LINE_MORE } from '../src/data/grammar/more';
import { makeRng } from '../src/core/rng';
import { newGame } from '../src/core/state';

const every = <T,>(f: (w: (typeof WORDS)[number]) => T[]) => WORDS.flatMap(f);

describe('the task line says what the sentence shows', () => {
  const da = every((w) => daWoAll(w, 60));
  const promptOf = (full: string) => da.find((t) => t.full === full)?.prompt ?? '';

  it('da- points back, or ahead to the clause behind it; wo- asks', () => {
    expect(promptOf('Ich warte darauf, dass du mir hilfst.')).toContain('指后面那句话');
    expect(promptOf('Sie träumt davon, reich zu sein.')).toContain('指后面那句话');
    expect(promptOf('Einige Wähler warteten Stunden darauf zu wählen.')).toContain('指后面那句话');
    expect(promptOf('Bist du damit nicht einverstanden?')).toContain('指前面说过的');
    // The wenn clause says when, not what about.
    expect(promptOf('Sprich nicht darüber, wenn meine Mutter dabei ist.')).toContain('指前面说过的');
    expect(promptOf('Worauf freust du dich?')).toContain('问什么事');
  });

  it('davon that only means «away» is no da- compound', () => {
    expect(da.some((t) => t.full === 'Die Blätter flogen mit dem Wind davon.')).toBe(false);
  });

  it('nouns made of adjectives: -es is promised only behind etwas, nichts, viel, wenig', () => {
    const rng = makeRng(4);
    const more = WORDS.flatMap((w) => [0, 1, 2, 3].map(() => lineMoreTaskOn('nomAdj', LINE_TEXT.nomAdj, w, rng)));
    for (const t of [...every((w) => allLineTasks(w, 'nomAdj')), ...more]) {
      if (!t) continue;
      expect(t.prompt.includes('+ es'), t.focus).toBe(/\b(etwas|nichts|viel|wenig) ___/i.test(t.focus));
    }
  });

  it('etwas takes was or das: das is not offered as the wrong one', () => {
    const rng = makeRng(5);
    const more = WORDS.flatMap((w) => [0, 1, 2].map(() => lineMoreTaskOn('relWas', LINE_TEXT.relWas, w, rng)));
    const etwas = [...every((w) => allLineTasks(w, 'relWas')), ...more].filter((t) => t && /etwas( gekauft)?, ___/.test(t.focus));
    expect(etwas.length).toBeGreaterThan(1);
    for (const t of etwas) expect(t!.options, t!.focus).not.toContain('das');
  });

  it('an indirect question keeps wie spät and welche Wohnung together in the wrong order too', () => {
    const wrong = (full: string) => every((w) => allLineTasks(w, 'indirect')).find((t) => t.answer === full)?.options?.find((o) => o !== full);
    expect(wrong('Kannst du mir sagen, wie spät es ist?')).toBe('Kannst du mir sagen, wie spät ist es?');
    expect(wrong('Ich kann mich nicht entscheiden, welche Wohnung ich nehme.')).toBe('Ich kann mich nicht entscheiden, welche Wohnung nehme ich.');
  });
});

describe('nicht: where it stands', () => {
  it('finds the place in a short statement and offers the two learners write', () => {
    expect(nichtPlaces('Das ist nicht teuer.')).toEqual({ without: 'Das ist teuer.', wrong: ['Das nicht ist teuer.', 'Das ist teuer nicht.'] });
    expect(nichtPlaces('Er kommt heute nicht.')?.wrong).toEqual(['Er nicht kommt heute.']);
    // noch nicht, nicht nur … sondern are asked elsewhere, side clauses have their own order.
    expect(nichtPlaces('Ich bin noch nicht fertig.')).toBeNull();
    expect(nichtPlaces('Ich weiß, dass er nicht kommt.')).toBeNull();
  });

  it('every question has one right sentence, and no wrong one is an accepted answer', () => {
    const all = [...every((w) => nichtAll(w, 60)), ...every((w) => nichtHandAll(w, 60))];
    expect(all.length).toBeGreaterThan(700);
    for (const t of all) {
      if (!t.options) continue;
      expect(new Set(t.options).size, t.answer).toBe(t.options.length);
      expect(t.options.filter((o) => gradeGram(t, o).ok), t.answer).toEqual([t.answer]);
    }
  });

  it('is only chosen at first and written from level 10', () => {
    const w = WORDS.find((x) => x.de === NICHT_ITEMS[0].keys[0])!;
    expect(nichtHandAll(w, NICHT_WRITE_LV - 1).every((t) => t.options)).toBe(true);
    const typed = nichtHandAll(w, NICHT_WRITE_LV).find((t) => !t.options)!;
    expect(gradeGram(typed, 'ich tanze nicht gern').ok).toBe(true);
    expect(gradeGram(typed, 'Ich nicht tanze gern.').ok).toBe(false);
  });

  it('nicht in front of heute only takes heute back: right, with a note', () => {
    const t = every((w) => nichtHandAll(w, 60)).find((x) => !x.options && x.answer === 'Wir fahren heute nicht nach Hause.')!;
    const v = gradeGram(t, 'Wir fahren nicht heute nach Hause.');
    expect(v.ok).toBe(true);
    expect(v.notes.join(' ')).toContain('Wir fahren heute nicht nach Hause.');
  });
});

describe('the past and the request in a whole sentence', () => {
  it('leaves out the finite verb and nothing that only looks like one', () => {
    expect(pastIn('Er kam gestern zu spät.').map((x) => x.inf)).toEqual(['kommen']);
    expect(pastIn('Sie stand früh auf.').map((x) => x.inf)).toEqual(['aufstehen']);
    expect(pastIn('Gebrauchte Bücher sind günstig.')).toEqual([]);
    expect(pastIn('Wenn ich mehr verdiente, würde ich umziehen.')).toEqual([]);
    expect(pastIn('Das Problem ist behoben.')).toEqual([]);
  });

  it('knows whom a request is said to, and what is none', () => {
    const r = (de: string, zh = '') => {
      const x = requestIn(de, zh);
      return x && `${x.whom} ${x.inf}`;
    };
    expect(r('Mach bitte das Fenster zu!')).toBe('du zumachen');
    expect(r('Steigen Sie an der nächsten Station aus und nehmen Sie die U2.')).toBe('Sie aussteigen');
    expect(r('Kommt endlich, Kinder!', '孩子们，快来！')).toBe('ihr kommen');
    expect(r('Liebe auf den ersten Blick gibt es wirklich.')).toBeNull();
    expect(r('Kommt drauf an.')).toBeNull();
    expect(r('Bitte bedenke, dass er noch jung ist.')).toBe('du bedenken');
  });

  it('there are enough of them, and each takes its own sentence', () => {
    const past = every((w) => praetAll(w));
    const imp = every((w) => impAll(w));
    expect(new Set(past.map((t) => t.focus)).size).toBeGreaterThan(1500);
    expect(new Set(imp.map((t) => t.focus)).size).toBeGreaterThan(600);
    for (const t of [...past, ...imp]) {
      expect(t.focus.replace(/（[^）]*）$/, '').replace('___', t.answer), t.focus).toBe(t.full);
      expect(gradeGram(t, t.answer).ok, t.focus).toBe(true);
    }
  });
});

describe('small gaps filled by hand', () => {
  it('every item has its blank, one right answer and no accepted one among the wrong', () => {
    for (const sys of ['posVerb', 'compare', 'adjPrep', 'woher'] as const) {
      expect(LINE_MORE[sys].length, sys).toBeGreaterThanOrEqual(18);
      for (const it of LINE_MORE[sys]) {
        expect(it.focus?.split('___').length, it.focus).toBe(2);
        expect(it.wrong ?? [], it.focus).not.toContain(it.ans);
        expect(it.keys.some((k) => WORDS.some((w) => w.de === k)), it.keys.join()).toBe(true);
      }
    }
  });

  it('the modal perfect names the verb of its own sentence', () => {
    const xs = every((w) => allLineTasks(w, 'modalPerf'));
    expect(xs.length).toBeGreaterThan(5);
    for (const t of xs) expect(t.prompt, t.focus).toContain(`选 ${t.answer} 还是`);
  });
});

it('the right answer has no fixed place among the choices', () => {
  const s = newGame('T', 'student', 0);
  s.level = 60;
  const rng = makeRng(9);
  for (const sys of ['wissen', 'nicht', 'posVerb'] as const) {
    const at = new Map<number, number>();
    for (const w of WORDS) {
      const t = gramTaskOf(s, sys, w, rng);
      if (t?.options) at.set(t.options.indexOf(t.answer), (at.get(t.options.indexOf(t.answer)) ?? 0) + 1);
    }
    const all = [...at.values()].reduce((a, b) => a + b, 0);
    expect(all, sys).toBeGreaterThan(20);
    expect((at.get(0) ?? 0) / all, sys).toBeLessThan(0.7);
  }
});
