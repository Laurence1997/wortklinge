import { describe, expect, it } from 'vitest';
import { opinionRule } from '../src/core/opinion';

describe('opinion rule (1.0.10 ux)', () => {
  it('accepts z. B. / z.B. as a reason', () => {
    expect(opinionRule('Ich finde das richtig, z. B. kann man im Bus lesen.').ok).toBe(true);
    expect(opinionRule('Ich finde das gut, man liest mehr, z.B. Bücher im Bus.').ok).toBe(true);
  });
  it('accepts pro/contra openers', () => {
    expect(opinionRule('Ich bin dafür, weil man so viel Geld sparen kann.').ok).toBe(true);
    expect(opinionRule('Ich bin dagegen, denn das ist für viele Leute zu teuer.').ok).toBe(true);
    expect(opinionRule('Ich bin gegen Autos in der Stadt, weil sie laut sind.').ok).toBe(true);
    expect(opinionRule('Ich bin fürs Homeoffice, weil man keine Zeit im Bus verliert.').ok).toBe(true);
    expect(opinionRule('Meines Erachtens ist das falsch, weil es niemandem hilft.').ok).toBe(true);
  });
  it('still rejects a non-opener and a missing reason', () => {
    expect(opinionRule('Ich bin fürchterlich müde, weil ich heute viel gearbeitet habe.').ok).toBe(false);
    expect(opinionRule('Ich bin dafür, das ist eine sehr gute Idee für alle.').why).toMatch(/理由/);
    expect(opinionRule('Ich bin der Ansicht, dass Handys stören, weil man nicht lernt.').ok).toBe(true);
  });
  it('takes the short ways people really disagree and agree (1.0.115)', () => {
    for (const x of ['Das sehe ich anders, weil man mit Apps kaum sprechen übt.', 'Da bin ich anderer Meinung, denn mit Apps übt man kaum das Sprechen.', 'Das stimmt nicht, weil man auch im Ausland Freunde findet.', 'Da bin ich dagegen, weil viele Leute dann zu viel arbeiten.', 'Das kann man so nicht sagen, denn auf dem Land gibt es oft keinen Bus.', 'Im Prinzip ja, aber nur, wenn man genug Zeit hat, weil Reisen teuer ist.', 'Nicht immer, denn manchmal tut die Wahrheit nur weh.', 'Ja, das finde ich auch, da man im Büro oft gestört wird.', 'Nein, man braucht ein Auto, um zur Arbeit zu kommen.']) expect([x, opinionRule(x).ok]).toEqual([x, true]);
  });
  it('is unsure, not against, when it only misses the pattern; too short is too short', () => {
    expect(opinionRule('Mit Geld kauft man Dinge, aber keine Freunde und keine Gesundheit.')).toMatchObject({ ok: false, unsure: true });
    expect(opinionRule('Da bin ich anderer Meinung, man lernt viel mehr beim Sprechen.')).toMatchObject({ ok: false, unsure: true });
    expect(opinionRule('Ich bin dafür.').unsure).toBeUndefined();
  });
});
