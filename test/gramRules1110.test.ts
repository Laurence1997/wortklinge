// 1.0.110: questions the rules used to make out of real sentences although the answer was wrong, two answers were
// right, or the sentence shows something else. Each of these sentences is still an example of its word.
import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/data/words';
import { GRAM_BLOCK2 } from '../src/data/grammar/gramBlock2';
import { allLineTasks, exampleLines, klammerWrong, LINE_LV, subOrderWrong } from '../src/core/gram/lines';
import { gramTaskKey, gramBlocked } from '../src/core/gram/block';
import { sepAll, timePrepAll } from '../src/core/gram/auto';
import { dieserAll, wissenAll } from '../src/core/gram/basics';
import type { GramSys, GramTask } from '../src/core/gram/task';

const wordsOf = (de: string) => WORDS.filter((w) => w.de === de);
const linesOf = (de: string) => wordsOf(de).flatMap((w) => exampleLines(w).map((l) => l.de));
const asked = (de: string, sys: GramSys) => wordsOf(de).flatMap((w) => allLineTasks(w, sys)).filter((t) => !gramBlocked(t));

describe('sentences a rule has to leave alone', () => {
  const NOT: Array<[GramSys, string, string, string]> = [
    // werden + infinitive is the future, however much gefallen, geben, gelingen look like participles.
    ['passive', 'gefallen', 'Ich glaube, das Buch wird ihr gefallen.', 'future'],
    ['passive', 'Mai', 'Ab Mai wird es mehr Geld geben.', 'future'],
    ['passive', 'Gewitter', 'Heute Nacht wird es ein Gewitter geben.', 'future'],
    ['passive', 'Nachfolger', 'Es wird uns sicherlich gelingen, einen Nachfolger zu finden.', 'future'],
    // … and the other way round.
    ['future', 'untersuchen', 'Er sagt, er werde den Fall untersuchen.', 'reported speech'],
    ['future', 'Bestimmung', 'Die Bestimmungen schreiben vor, dass Aufzüge gewartet werden müssen.', 'passive'],
    ['plq', 'abgefahren', 'Das Konzert gestern Abend war echt abgefahren, du hättest kommen sollen!', 'an adjective'],
    ['woher', 'Bäcker', 'Ich hole schnell Brötchen beim Bäcker.', 'vom Bäcker is right too'],
    ['passAlt', 'absurd', 'Es ist absurd zu versuchen, ihn zu überreden.', 'not: can be tried'],
    ['compare', 'Ausmaß', 'Das Ausmaß der Schäden wurde erst am nächsten Morgen sichtbar.', 'next, not nearest'],
    ['subOrder', 'Register', 'Sie überflog das Register, um zu sehen, ob ihr Name darin stand.', 'ihr Name: her name'],
    ['subOrder', 'traurig', 'Sie war traurig, weil ihr Freund nach Spanien gezogen ist.', 'ihr Freund: her friend'],
    ['subOrder', 'Nickerchen', 'Es kann sein, dass ich bald aufgebe und stattdessen ein Nickerchen mache.', 'two verbs'],
    ['klammer', 'nüchtern', 'Wir müssen nüchtern bleiben und die Realität sehen.', 'two infinitives'],
    ['klammer', 'melken', 'Ich muss hingehen und die Kühe melken.', 'two infinitives'],
    ['dblObj', 'Stirn', 'Wische dir den Schweiß von der Stirn.', 'made «den Schwei dirß»'],
    ['twoway', 'Rezeption', 'Die Rezeption ist gegenüber den Aufzügen.', 'gegenüber is not über'],
    ['alsWenn', 'Paket', 'Das Paket ist schneller gekommen, als ich dachte.', 'schneller als'],
    ['zuInf', 'Gelächter', 'Damit löste er schallendes Gelächter aus.', 'damit = with that'],
    ['relative', 'Mai', 'Im Mai blüht überall der Flieder, das riecht wunderbar.', 'a main clause'],
    ['genPrep', 'Wächter', 'Die Diebe stahlen das Gemälde aus dem Museum, während der Wächter schlief.', 'während + clause'],
  ];
  it.each(NOT)('%s, %s: %s (%s)', (sys, word, de) => {
    expect(linesOf(word)).toContain(de);
    expect(asked(word, sys).map((t) => t.full)).not.toContain(de);
  });

  it('time prepositions: the good thing about winter is no point in time', () => {
    const de = 'Das Gute am Winter ist, dass es keine Mücken gibt.';
    expect(linesOf('Mücke')).toContain(de);
    expect(wordsOf('Mücke').flatMap((w) => timePrepAll(w, 200)).filter((t) => !gramBlocked(t)).map((t) => t.full)).not.toContain(de);
  });

  it('… but the plain ones are asked', () => {
    const some = (sys: GramSys) => WORDS.some((w) => allLineTasks(w, sys).length > 0);
    for (const sys of ['passive', 'future', 'plq', 'subOrder', 'klammer', 'dblObj', 'twoway', 'alsWenn', 'relative', 'genPrep'] as GramSys[]) expect(some(sys), sys).toBe(true);
    expect(klammerWrong('Ich muss heute Brot kaufen.')).toBe('Ich muss kaufen heute Brot.');
    expect(subOrderWrong('Ich bleibe hier, weil ich heute müde bin.')).toBe('Ich bleibe hier, weil ich bin heute müde.');
    expect(subOrderWrong('Ich weiß, dass ihr morgen kommt.')).toBe('Ich weiß, dass ihr kommt morgen.');
  });
});

describe('two right answers', () => {
  const all = (sys: GramSys): GramTask[] => WORDS.flatMap((w) => allLineTasks(w, sys));

  it('sofern and soweit, während and innerhalb: one is never the wrong option beside the other', () => {
    const pair = (sys: GramSys, a: string, b: string, when: RegExp) => {
      for (const t of all(sys)) {
        const ans = t.answer.toLowerCase();
        const other = ans === a ? b : ans === b ? a : null;
        if (other && when.test(t.full!)) expect(t.options!.map((o) => o.toLowerCase()), t.full).not.toContain(other);
      }
    };
    pair('b2Conj', 'sofern', 'soweit', /./);
    pair('genPrep', 'während', 'innerhalb', /(während|innerhalb) (der Arbeitszeit|der Öffnungszeiten|der Woche)/i);
    expect(all('b2Conj').some((t) => t.answer.toLowerCase() === 'sofern')).toBe(true);
    expect(all('genPrep').some((t) => t.answer.toLowerCase() === 'während')).toBe(true);
  });

  it('two-way prepositions ask for places, not for what a verb or a noun wants', () => {
    for (const t of all('twoway')) expect(t.full, t.focus).not.toMatch(/über (den|die|das|einen|eine|ein) (Termin|Preis|Vorlage|Antrag|Agentur|Anzeige|Plattform|Periode|Million|Runden|Minister)/);
  });

  it('Hebe / Heb das Papier auf: a command with or without its -e', () => {
    const t = wordsOf('aufheben').flatMap((w) => sepAll(w, 200)).find((x) => x.full === 'Hebe das Papier da vom Boden auf!');
    expect(t?.answer).toBe('Hebe … auf');
    expect(t?.alts).toContain('Heb … auf');
  });

  it('dieser / welcher: the hint says «these» when the sentence means more than one', () => {
    for (const w of WORDS) for (const t of dieserAll(w, 200)) if (/（这个/.test(t.focus)) expect(t.zh, t.full).not.toMatch(/^这些/);
  });

  it('wissen and kennen: one of them fits', () => {
    for (const w of WORDS) for (const t of wissenAll(w, 200)) expect(t.options?.length ?? 2, t.full).toBeGreaterThan(1);
  });
});

describe('blocked by hand', () => {
  it('has a reason for each, and none of them is asked', () => {
    expect(GRAM_BLOCK2.size).toBeGreaterThan(20);
    for (const why of GRAM_BLOCK2.values()) expect(why).toMatch(/[\u4e00-\u9fff]/);
    let hit = 0;
    for (const sys of Object.keys(LINE_LV) as GramSys[]) for (const w of WORDS) for (const t of allLineTasks(w, sys)) if (GRAM_BLOCK2.has(gramTaskKey(t))) {
      hit++;
      expect(gramBlocked(t), t.full).toBe(true);
    }
    expect(hit).toBeGreaterThan(5);
  });
});
