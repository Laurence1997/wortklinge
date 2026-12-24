// 1.0.110: 排句 counts every order that is good German, and leaves out sentences where nobody can say for sure.
import { describe, expect, it } from 'vitest';
import { EXAMPLES, parse } from '../src/core/cloze';
import { modalSentences, modalTask } from '../src/core/gram/a1';
import { typedOrder } from '../src/core/gram/hook';
import { gradeGram } from '../src/core/gram/task';
import { chunks, goodOrders } from '../src/core/order';
import { makeRng } from '../src/core/rng';
import { gradeOrder, orderTask, ownOrder } from '../src/core/writing';
import { MODAL_EX } from '../src/data/grammar/a1';
import { WORDS } from '../src/data/words';

const BY_DE = new Map(WORDS.map((w) => [w.de, w]));

describe('排句：别的语序也对', () => {
  it('heute, im Park, das Buch may change places', () => {
    const same = (a: string, b: string) => expect([a, gradeOrder(b, a)]).toEqual([a, true]);
    same('Ich treffe Lina am Sonntag.', 'Ich treffe am Sonntag Lina.');
    same('Wir haben gestern die Grenze überschritten.', 'Wir haben die Grenze gestern überschritten');
    same('Ich muss heute ein Geschenk für Anna kaufen.', 'ich muss heute für anna ein geschenk kaufen');
    same('Am Samstag spielen wir mit den Nachbarn Bingo im Gemeindehaus.', 'Am Samstag spielen wir im Gemeindehaus mit den Nachbarn Bingo.');
    same('Bei der Wohnungssuche helfen mir Freunde und Kollegen.', 'Bei der Wohnungssuche helfen mir Kollegen und Freunde.');
    same('Das Wetter ist heute schön.', 'Das Wetter ist schön heute.');
    same('Kannst du bitte die Tür öffnen?', 'Kannst du die Tür bitte öffnen?');
    same('Bei der Wohnungsübergabe hat der Vermieter uns die Schlüssel übergeben.', 'Bei der Wohnungsübergabe hat uns der Vermieter die Schlüssel übergeben.');
  });

  it('the verb, the pronoun, the end of the frame and the goal keep their place', () => {
    const not = (a: string, b: string) => expect([b, gradeOrder(b, a)]).toEqual([b, false]);
    not('Wir haben gestern die Grenze überschritten.', 'Wir gestern haben die Grenze überschritten.');
    not('Wir haben gestern die Grenze überschritten.', 'Wir haben überschritten gestern die Grenze.');
    not('Ich muss jetzt nach Hause gehen.', 'Ich muss nach Hause jetzt gehen.');
    not('Ich fahre jeden Tag mit dem Bus zur Arbeit.', 'Ich fahre zur Arbeit jeden Tag mit dem Bus.');
    not('Ich möchte dir ein Buch geben.', 'Ich möchte ein Buch dir geben.');
    not('Ich schreibe meiner Oma einen Brief.', 'Ich schreibe einen Brief meiner Oma.');
    not('Ich mag den Duft von frischem Brot.', 'Ich mag von frischem Brot den Duft.');
    not('Er ist ein Fachmann für die Literatur dieses Jahrhunderts.', 'Er ist dieses Jahrhunderts ein Fachmann für die Literatur.');
    not('Viele Menschen träumen von einer besseren Welt.', 'Viele Menschen träumen Welt von einer besseren.');
    not('Wo gibt es hier eine Apotheke?', 'Wo gibt eine Apotheke es hier?');
    not('Gib mir bitte eine Decke.', 'Gib eine Decke mir bitte.');
  });

  it('1.0.115: orders no teacher would let stand are not «also right»', () => {
    const not = (a: string, b: string) => expect([b, gradeOrder(b, a)]).toEqual([b, false]);
    not('Ich habe morgen einen Termin beim Arzt.', 'Ich habe einen Termin morgen beim Arzt.');
    not('Wir fahren nächste Woche in den Urlaub.', 'Wir fahren in den Urlaub nächste Woche.');
    not('Er wurde zu drei Jahren Haft verurteilt.', 'Er wurde Haft zu drei Jahren verurteilt.');
    not('Sie war eine große und schlanke Blondine.', 'Sie war schlanke Blondine und eine große.');
    not('Der Film spielt in der Berliner Unterwelt der Zwanzigerjahre.', 'Der Film spielt Unterwelt der Zwanzigerjahre in der Berliner.');
    not('Ich gehe normalerweise um neun ins Bett.', 'Ich gehe um neun normalerweise ins Bett.');
    not('Das ist für uns heute das wichtigste Ziel.', 'Das ist das wichtigste Ziel für uns heute.');
    not('Heute kochen meine Eltern gemeinsam.', 'Heute kochen gemeinsam meine Eltern.');
    not('Du hättest vor anderthalb Stunden anfangen sollen.', 'Du hättest Stunden vor anderthalb anfangen sollen.');
    not('Er wartet jeden Morgen auf den Bus.', 'Er wartet auf den Bus jeden Morgen.');
  });

  it('1.0.115: an adjective and its preposition stand either way round, side by side', () => {
    const same = (a: string, b: string) => expect([b, gradeOrder(b, a)]).toEqual([b, true]);
    same('Sie ist mit der Korrektur der Übungen fertig.', 'Sie ist fertig mit der Korrektur der Übungen.');
    same('Viele Länder sind von der Landwirtschaft abhängig.', 'Viele Länder sind abhängig von der Landwirtschaft.');
    same('Wir sind sehr stolz auf unsere Mannschaft.', 'Wir sind auf unsere Mannschaft sehr stolz.');
    expect(gradeOrder('Wer ist verantwortlich hier für die Reparaturen?', 'Wer ist hier für die Reparaturen verantwortlich?')).toBe(false);
    expect(gradeOrder('Die Farbe passt zu deinem Kleid gut.', 'Die Farbe passt gut zu deinem Kleid.')).toBe(false);
  });

  it('a sentence whose part may belong to the noun or to the verb is not asked', () => {
    for (const s of ['Ich repariere gern den Schaden am Fahrrad.', 'Kennst du das Café am Bahnhof?', 'Ich suche ein Buch über Spanien im Mittelalter.']) expect([s, goodOrders(s)]).toEqual([s, null]);
  });

  it('a sentence whose particles change the meaning with their place is not asked', () => {
    for (const s of ['Ich habe schon das Buch gelesen.', 'Du kannst das Ticket nur einmal am Tag benutzen.', 'Wir müssen auch sein Alter berücksichtigen.', 'Er ist nicht mein Bruder. Er ist mein Vetter.']) expect([s, goodOrders(s)]).toEqual([s, null]);
  });

  it('every question: its own order counts, the blocks shown are never a right order, the first block is named', () => {
    const rng = makeRng(5);
    let made = 0, more = 0;
    for (const w of WORDS) {
      const t = orderTask(w, rng);
      if (!t) continue;
      made++;
      const all = goodOrders(t.answer)!;
      if (all.length > 1) more++;
      expect(gradeOrder(t.answer, t.answer)).toBe(true);
      expect(ownOrder(t.answer, t.answer)).toBe(true);
      expect(gradeOrder(t.shown.join(' '), t.answer)).toBe(false);
      expect(t.answer.startsWith(t.first)).toBe(true);
      expect([...t.shown].sort()).toEqual([...chunks(t.answer)].sort());
      // Every order uses exactly the sentence's words.
      const bag = (x: string) => x.replace(/[.,;:!?]/g, '').split(/\s+/).sort().join(' ');
      for (const o of all) expect(bag(o)).toBe(bag(t.answer));
    }
    expect(made).toBeGreaterThan(4500);
    expect(more).toBeGreaterThan(400);
  });

  it('ihr + noun group: the person stands alone, the possessive leans on its noun', () => {
    expect(chunks('Könnt ihr den Tisch abwischen?')).toEqual(['Könnt', 'ihr', 'den Tisch', 'abwischen']);
    expect(chunks('Sie hat ihr Buch vergessen.')).toEqual(['Sie', 'hat', 'ihr Buch', 'vergessen']);
  });
});

describe('情态动词排句', () => {
  it('no modal is slipped into an ich-sentence any more: own examples or hand-written lines only', () => {
    const own = new Set(Object.values(EXAMPLES).flat().map(parse).filter((p) => !!p).map((p) => (p!.before + p!.blank + p!.after).replace(/\s+/g, ' ').trim()));
    const hand = new Set(Object.values(MODAL_EX).flat().map((l) => l.split('|')[0]));
    for (const w of WORDS) for (const x of modalSentences(w)) expect([x.de, own.has(x.de) || hand.has(x.de)]).toEqual([x.de, true]);
  });

  it('the hand-written lines can all be asked, end in their verb and have Chinese', () => {
    for (const [verb, lines] of Object.entries(MODAL_EX)) {
      expect([verb, BY_DE.get(verb)?.pos]).toEqual([verb, 'v']);
      for (const l of lines) {
        const [de, zh] = l.split('|');
        expect(de).toMatch(new RegExp(`^Ich (muss|möchte|kann|will) .*${verb}\\.$`));
        expect(zh).toMatch(/^我/);
        const n = chunks(de).length;
        expect([de, n >= 3 && n <= 6, !!goodOrders(de)]).toEqual([de, true, true]);
      }
    }
  });

  it('another right order counts and says so', () => {
    const w = BY_DE.get('treffen')!;
    const rng = makeRng(2);
    for (let i = 0; i < 40; i++) {
      const t = modalTask(w, rng)!;
      expect(t.prompt).toContain('开头');
      for (const a of t.alts ?? []) {
        const v = gradeGram(t, a);
        expect(v.ok).toBe(true);
        expect(v.notes.join()).toContain('你的语序也对');
      }
      expect(gradeGram(t, t.answer).notes.join()).not.toContain('你的语序也对');
    }
  });
});

describe('语序题打字', () => {
  const base = { sys: 'klammer' as const, prompt: '情态动词 + 原形：选语序正确的一句', focus: '', tier: 0 as const, rule: '', zh: '我今晚想吃披萨。' };
  it('accepts the other right orders of the rest, typed alone or as the whole sentence', () => {
    const right = 'Ich möchte heute Abend Pizza essen.';
    const t = typedOrder({ ...base, answer: right, options: [right, 'Ich möchte essen heute Abend Pizza.'], full: right }, () => 0.3)!;
    for (const a of ['heute Abend Pizza essen', right]) expect([a, gradeGram(t, a).ok]).toEqual([a, true]);
    // 1.0.115: time stands in front of a new thing (Pizza), not behind it.
    for (const a of ['heute Abend essen Pizza', 'Abend heute Pizza essen', 'Pizza heute Abend essen', 'Ich möchte Pizza heute Abend essen.']) expect([a, gradeGram(t, a).ok]).toEqual([a, false]);
    expect(gradeGram(t, right).notes.join()).not.toContain('你的语序也对');
  });
  it('双宾语 keeps the pronoun in front', () => {
    const right = 'Kannst du mir die Milch reichen?';
    const t = typedOrder({ ...base, sys: 'dblObj', answer: right, options: [right, 'Kannst du die Milch mir reichen?'], full: right }, () => 0.3)!;
    expect(gradeGram(t, 'mir die Milch reichen').ok).toBe(true);
    expect(gradeGram(t, 'die Milch mir reichen').ok).toBe(false);
  });
});
