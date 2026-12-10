import { describe, it, expect } from 'vitest';
import { sentenceShape } from '../src/core/aiPractice';
const c = (s: string, n = 3) => sentenceShape(s, n);
describe('sentenceShape (三角度体检 3)', () => {
  it('rejects', () => {
    for (const s of ['ziehen ziehen ziehen', 'Zimmer und Problem gut', 'das Zimmer schön groß']) expect(c(s), s).not.toBeNull();
  });
  it('accepts', () => {
    for (const s of ['Ich ziehe in ein Zimmer.', 'Das Zimmer ist groß.', 'Wir ziehen morgen um.', 'Mach das Fenster zu!', 'Berlin ist schön.', 'Gestern war ich krank.', 'Meine Mutter kochte Suppe.', 'Er fuhr nach Hause.', 'Man kann hier parken.', 'Die Kinder spielen im Park.', 'Ich habe ein Problem mit dem Zimmer.']) expect(c(s), s).toBeNull();
  });
});
describe('imp', () => { it('x', () => {
  expect(c('Zimmer Problem gut!')).not.toBeNull();
  expect(c('Komm bitte schnell!')).toBeNull();
  expect(c('Kommen Sie bitte herein!')).toBeNull();
  expect(c('Hilf mir bitte!')).toBeNull();
});});
