// 1.0.115: does the verb fit the subject, and does it stand where German wants it? The checks may miss a mistake, but they
// must never call a right sentence wrong — every example sentence of the word list goes through them.
import { describe, expect, it } from 'vitest';
import { gradeCompose, sentenceShape } from '../src/core/aiPractice';
import { EXAMPLES, parse } from '../src/core/cloze';
import { orderSlips, personSlips } from '../src/core/finite';
import { WORDS } from '../src/data/words';

const W = (de: string) => WORDS.find((w) => w.de === de)!;
const examples = new Set(WORDS.flatMap((w) => (EXAMPLES[w.id] ?? []).map(parse).filter((p) => !!p).map((p) => (p!.before + p!.blank + p!.after).replace(/\s+/g, ' ').trim())));

describe('主语和动词配不配', () => {
  const WRONG = ['Ich wohnst hier.', 'Auch ich reitet gern.', 'Nur du kennt den Weg.', 'Du wohnt in Köln.', 'Er gehen nach Hause.', 'Wir geht ins Kino.', 'Ihr gehen nach Hause.', 'Heute gehst ich ins Kino.', 'Morgen kommst er.', 'Mein Bruder arbeiten in Berlin.', 'Der Mann heißen Peter.', 'Ich bleibe zu Hause, weil ich müde bist.', 'Wenn du Zeit haben, ruf mich an.', 'Kommen du mit?', 'Hier können man parken.', 'Man müssen hier warten.', 'Ich trinkt gern Tee.', 'Du trinke Kaffee.', 'Sie wohne in Berlin.', 'Ich esse Brot und du trinke Wasser.', 'Am Montag arbeiten ich nicht.', 'Er habe einen Hund.', 'Sprechen er Deutsch?', 'Wo wohnst er?', 'Wir hat keine Zeit.', 'Du bin nett.', 'Ich ist krank.', 'Dann nehmen er den Bus.', 'Mein Vater kochen gern.', 'Warum lernen du Deutsch?'];
  const RIGHT = ['Auch ich reite gern.', 'Auch sie habe ich eingeladen.', 'Nur ihr hilft niemand.', 'Selbst er weiß es nicht.', 'Können Sie bitte das Fenster schließen?', 'Heute muss ich arbeiten.', 'Ich habe es meinen Eltern gesagt.', 'Mein Bruder und ich spielen Fußball.', 'Gestern wollten mein Bruder und ich kochen.', 'Er sagt, er habe keine Zeit.', 'Sie habe ich gestern gesehen.', 'Ihr hilft niemand.', 'Ihr gefallen die Schuhe.', 'Ich glaube du hast recht.', 'Ich denke wir gehen jetzt.', 'Der Grund sind die hohen Kosten.', 'Es kommen viele Leute.', 'Es lebe der König!', 'Warte du hier.', 'Kommen du und dein Bruder mit?', 'Wenn du essen willst, komm.', 'Du und ich gehen ins Kino.', 'Das weiß ich nicht.', 'Hast du meine Schlüssel gesehen?', 'Der Kuchen schmeckt gut.', 'Den Kuchen essen wir morgen.', 'Mein Vater, meine Mutter und ich fahren nach Rom.', 'Laut Bericht gebe es keine Verletzten.', 'Ich weiß nicht, ob er kommt.', 'Als ich klein war, wohnte ich in Köln.', 'Sie arbeiten viel.', 'Ihr Essen schmeckt gut.', 'Was machen du und Anna am Wochenende?', 'Weil ich arbeiten muss, habe ich keine Zeit.', 'Wo sind sie?', 'Da ich krank bin, bleibe ich im Bett.', 'Er war krank, sei aber gekommen.', 'Ich gehe, bis ich müde bin.', 'Wie heißt du?', 'Wer sind Sie?', 'Lesen und schreiben kann ich gut.', 'Schwimmen kann er nicht.', 'Um gut zu lernen gehe ich in die Bibliothek.', 'Heute kochen mein Bruder und ich.'];

  it('finds the wrong ending', () => {
    for (const x of WRONG) expect([x, personSlips(x).length > 0]).toEqual([x, true]);
  });
  it('says the right form', () => {
    expect(personSlips('Ich wohnst hier.')[0]).toMatchObject({ bad: 'Ich wohnst', right: 'wohne' });
    expect(personSlips('Mein Bruder arbeiten in Berlin.')[0]).toMatchObject({ right: 'arbeitet' });
  });
  it('leaves right sentences alone', () => {
    for (const x of RIGHT) expect([x, personSlips(x).map((s) => s.bad)]).toEqual([x, []]);
  });
});

describe('动词的位置', () => {
  const WRONG = ['Heute ich gehe ins Kino.', 'Gestern ich war krank.', 'Dann wir fahren nach Köln.', 'Ich in Berlin wohne.', 'Ich Tee trinke gern.', 'Er immer trinkt Kaffee.', 'Wir morgen fahren nach Hause.', 'Wenn es regnet, ich bleibe zu Hause.', 'Weil ich krank bin, ich gehe nicht.', 'Ich komme nicht, weil ich habe keine Zeit.', 'Ich glaube, dass er kommt morgen.', 'Ich bin müde, weil ich habe nicht geschlafen.', 'Ich gehe, weil ich will schlafen.', 'Deshalb ich lerne Deutsch.', 'Man in Deutschland trinkt viel Bier.', 'Manchmal er kocht für mich.', 'Ich gestern habe gearbeitet.', 'Leider ich kann nicht kommen.', 'Ich weiß nicht, ob er hat Zeit.', 'Zuerst ich esse, dann ich gehe.'];
  const RIGHT = ['Heute gehe ich ins Kino.', 'Ich selbst habe das gesehen.', 'Wir beide gehen ins Kino.', 'Ob du willst oder nicht, ich komme.', 'Weil wir essen wollen, kochen wir.', 'Ich komme nicht, weil ich arbeiten muss.', 'Ich komme spät, weil ich habe arbeiten müssen.', 'Wenn du mich fragst, ich finde das gut.', 'Ich weiß, dass er verheiratet ist.', 'Weil er besucht wurde, blieb er.', 'Er aber blieb zu Hause.', 'Ich als Arzt sage das.', 'Dann er!', 'Wir Chinesen essen gern warm.', 'Er sagt, dass er kommt.', 'Ich denke, dass wir gehen sollten.', 'Heute er, morgen ich.', 'Ich persönlich finde das gut.', 'Morgen früh fahre ich.', 'Ich habe gestern gearbeitet.', 'Ich will nicht, dass du gehst.', 'Er kommt, wenn er kann.', 'Als ich kam, war er weg.', 'Ich gern!', 'Wenn ich Zeit habe, rufe ich dich an.'];
  const found = (x: string) => orderSlips(x).length + personSlips(x).length > 0;
  it('finds the verb in the wrong place', () => {
    for (const x of WRONG) expect([x, found(x)]).toEqual([x, true]);
  });
  it('leaves right sentences alone', () => {
    for (const x of RIGHT) expect([x, found(x)]).toEqual([x, false]);
  });
});

describe('词表全部例句', () => {
  it('no example sentence is called wrong', () => {
    expect(examples.size).toBeGreaterThan(20000);
    const bad = [...examples].filter((x) => personSlips(x).length || orderSlips(x).length);
    expect(bad).toEqual([]);
  }, 60000);
});

describe('造句：像不像一句话', () => {
  it('names the verb behind a typo, asks for a verb when there is none', () => {
    expect(sentenceShape('Ich spilen Fußball.', 3)).toContain('spielen');
    for (const x of ['ziehen ziehen ziehen', 'Zimmer und Problem gut', 'das Zimmer schön groß', 'Meine Bruder sehr nett', 'Der Tisch in der Küche', 'Ich gern Pizza', 'Ein großes Haus in Berlin']) expect([x, sentenceShape(x, 3) !== null]).toEqual([x, true]);
    for (const x of ['Können Sie bitte warten?', 'Rauchen ist hier verboten.', 'Ein Bier, bitte!', 'Ich hab keine Zeit.', 'Teil die Pizza bitte.', 'Falls du dich verirrst, frag jemanden!']) expect([x, sentenceShape(x, 3)]).toEqual([x, null]);
  });
  it('counts every form of the word, and only the word', () => {
    const cases: Array<[string, string, boolean]> = [
      ['E-Mail', 'Ich schreibe eine E-Mail.', true], ['E-Mail', 'Ich habe zwei E-Mails bekommen.', true], ['S-Bahn', 'Die S-Bahnen fahren heute nicht.', true], ['T-Shirt', 'Ich kaufe zwei T-Shirts.', true],
      ['leise', 'Er spricht leiser als du.', true], ['müde', 'Die müden Kinder schlafen.', true], ['böse', 'Er ist ein böser Mann.', true], ['letzte', 'Das war mein letzter Tag.', true], ['teuer', 'Das ist ein teures Auto.', true], ['dunkel', 'Die dunklen Zimmer sind klein.', true],
      ['Kollege', 'Heute muss ich mit meinem Kollegen sprechen.', true], ['Tisch', 'Ich habe es meinen Eltern am Tisch gesagt.', true], ['trinken', 'Ich trinkst gern Tee.', false], ['arm', 'Die Armee kommt morgen.', false],
    ];
    for (const [w, t, want] of cases) expect([t, gradeCompose(t, W(w)).ok]).toEqual([t, want]);
  });
});
