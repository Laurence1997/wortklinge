import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { daWoAll } from '../src/core/gram/basics';
import { allLineTasks, LINE_TEXT } from '../src/core/gram/lines';
import { lineMoreTaskOn } from '../src/core/gram/gaps';
import { makeRng } from '../src/core/rng';

const every = <T,>(f: (w: (typeof WORDS)[number]) => T[]) => WORDS.flatMap(f);

describe('the task line says what the sentence shows', () => {
  const da = every(daWoAll);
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
