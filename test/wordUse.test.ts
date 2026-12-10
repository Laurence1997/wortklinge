// 1.0.93 (Lucas 12-10: 「有些词用到了，也被判为没用到」): one check for 「用上了这个词」 everywhere, and the AI
// function's rule can no longer miss a form the game accepts.
import { describe, expect, test } from 'vitest';
import { findUse, usesWord } from '../src/core/journal';
import { sendForms, wordForms } from '../src/net/aiTutor';
import { WORDS } from '../src/data/words';

const W = (de: string) => {
  const w = WORDS.find((x) => x.de === de);
  if (!w) throw new Error(`no word ${de}`);
  return w;
};

// The rule of supabase/functions/ai-tutor (deployed version 9 and the 1.0.93 file alike): every part of one form,
// each a token or a token with up to three more letters.
const norm = (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
function tokenIs(t: string, p: string): boolean {
  if (t === p) return true;
  if (p.length >= 4 && t.startsWith(p) && t.length <= p.length + 3) return true;
  if (p.length === 3 && t.startsWith(p) && /^(e|en|em|er|es)$/.test(t.slice(3))) return true;
  if (p.length >= 5 && p.endsWith('en')) {
    const st = p.slice(0, -2);
    return t === `ge${st}t` || t === `ge${st}et` || t === `${st}et`;
  }
  return false;
}
const serverUses = (text: string, forms: string[]) => {
  const words = norm(text).split(/[^a-z]+/).filter(Boolean);
  return forms.some((f) => norm(f).split(/\s+/).filter(Boolean).every((p) => words.some((t) => tokenIs(t, p))));
};

const USED: Array<[string, string]> = [
  // strong verbs: Präteritum, Partizip II, e → i present and imperative
  ['gehen', 'Gestern ging ich nach Hause.'], ['gehen', 'Ich bin nach Hause gegangen.'],
  ['nehmen', 'Er nimmt den Bus.'], ['nehmen', 'Ich habe den Bus genommen.'], ['nehmen', 'Nimm den Bus!'],
  ['essen', 'Ich habe Pizza gegessen.'], ['helfen', 'Hilf mir!'], ['fahren', 'Er fährt nach Berlin.'],
  ['verstehen', 'Ich habe das verstanden.'], ['bekommen', 'Ich bekam einen Brief.'], ['treffen', 'Wir trafen uns.'],
  // irregular and modal verbs
  ['sein', 'Ich war müde.'], ['haben', 'Ich hatte keine Zeit.'], ['werden', 'Es wurde kalt.'], ['wissen', 'Ich wusste das nicht.'],
  ['können', 'Ich konnte nicht kommen.'], ['bringen', 'Er brachte Brot.'], ['denken', 'Ich habe an dich gedacht.'], ['tun', 'Was hast du getan?'],
  // separable verbs, split or joined
  ['anrufen', 'Ich rufe dich morgen an.'], ['anrufen', 'Er rief mich gestern an.'], ['anrufen', 'Ich habe dich angerufen.'],
  ['einkaufen', 'Ich kaufe heute ein.'], ['einkaufen', 'Ich gehe einkaufen.'], ['aufstehen', 'Ich stehe um sieben auf.'],
  // sich verbs: sich is never required
  ['freuen', 'Ich freue mich auf das Wochenende.'], ['beeilen', 'Beeil dich!'], ['setzen', 'Er hat sich gesetzt.'],
  // nouns: umlaut plural, dative plural, weak nouns
  ['Mann', 'Die Männer sind hier.'], ['Mann', 'Ich helfe den Männern.'], ['Haus', 'Wir wohnen in den Häusern.'],
  ['Zug', 'Die Züge kommen.'], ['Student', 'Ich kenne den Studenten.'], ['Name', 'Ich kenne seinen Namen.'],
  // adjectives: endings, comparative, superlative, irregular comparison
  ['groß', 'Mein Haus ist größer.'], ['alt', 'Er ist älter als ich.'], ['gut', 'Das ist besser.'], ['viel', 'Ich brauche mehr Zeit.'],
  ['schön', 'Das ist die schönste Stadt.'], ['teuer', 'Das ist teurer.'], ['dunkel', 'Es wird dunkler.'], ['teuer', 'Das ist eine teure Wohnung.'],
  // ae/oe/ue/ss and case never count
  ['Gepäck', 'wo ist mein gepaeck'], ['groß', 'das ist GROESSER'],
];

describe('findUse', () => {
  test.each(USED)('%s in «%s»', (de, text) => {
    const w = W(de);
    expect(findUse(text, w)).not.toBeNull();
    expect(usesWord(text, w)).toBe(true);
  });

  test('a split separable verb returns the verb form and its particle', () => {
    expect(findUse('Ich rufe dich morgen an.', W('anrufen'))).toEqual(['rufe', 'an']);
  });

  test.each([
    ['Tee', 'Ich trinke Teer.'], ['Ende', 'Das Spiel endet.'], ['alt', 'Ich halte das.'], ['gut', 'Das ist bestimmt so.'],
    ['arm', 'Er ist in der Armee.'], ['Mann', 'Die Mannschaft spielt.'], ['viel', 'Vielleicht morgen.'], ['hell', 'Ich helfe dir.'],
    ['anrufen', 'Ich rufe dich.'],
  ])('not %s in «%s»', (de, text) => {
    expect(findUse(text, W(de))).toBeNull();
  });
});

describe('the AI function agrees with the game', () => {
  test.each(USED)('%s in «%s»', (de, text) => {
    const w = W(de);
    expect(serverUses(text, sendForms(text, w))).toBe(true);
  });

  test('the old forms list missed these (the bug Lucas saw)', () => {
    const missed = USED.filter(([de, text]) => !serverUses(text, wordForms(W(de))));
    expect(missed.length).toBeGreaterThan(15);
  });

  test('a word that is not there stays missing, and the dictionary forms stay for the NPC leak check', () => {
    const w = W('nehmen');
    expect(serverUses('Ich fahre mit dem Bus.', sendForms('Ich fahre mit dem Bus.', w))).toBe(false);
    expect(sendForms('Ich habe ihn genommen.', w)[0]).toBe('genommen');
    expect(sendForms('Ich habe ihn genommen.', w)).toEqual(expect.arrayContaining(wordForms(w)));
    expect(sendForms('Ich habe ihn genommen.', w).length).toBeLessThanOrEqual(20);
  });
});

describe('sentenceShape: imperatives without «!» (1.0.93)', async () => {
  const { sentenceShape } = await import('../src/core/aiPractice');
  test.each(['Nimm den Bus.', 'Hilf mir bitte.', 'Mach das Fenster zu.', 'Kommen Sie bitte herein.', 'Lies das Buch.'])('«%s» is a sentence', (t) => {
    expect(sentenceShape(t, 3)).toBeNull();
  });
  test.each(['Der Bus heute.', 'Zimmer und Problem gut.'])('«%s» still is not', (t) => {
    expect(sentenceShape(t, 3)).not.toBeNull();
  });
});

describe('AI 对话 reward share (1.0.93)', async () => {
  const { duelShare } = await import('../src/core/aiPractice');
  test('gold follows the share of words used; none used pays nothing', () => {
    expect(duelShare(0, 4)).toBe(0);
    expect(duelShare(1, 4)).toBe(0.25);
    expect(duelShare(4, 4)).toBe(1);
    expect(duelShare(0, 0)).toBe(1);
  });
});
