// 界面减法版 (1.0.108): one German line per question, and the same line once it is answered (src/ui/battleLine.ts).
import { describe, expect, it } from 'vitest';
import { newGame, maxHp } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { makeQuestion, startBattle, type Question } from '../src/core/combat';
import { WORDS } from '../src/data/words';
import { askLine, blankAnswers, doneLine, ems, fitLine, gapParts, gapWidth, LINE_STEPS, markDiff, markWord, offLine, onPaper, tailNote, whereOff, whyNotes, type DonePart, type LinePart } from '../src/ui/battleLine';

const q = (x: Partial<Question>): Question => ({ type: 'cloze', prompt: '', focus: '', ...x }) as Question;
const str = (parts: Array<LinePart | DonePart>) => parts.map((p) => (p.k === 'gap' ? '[ ]' : p.k === 'text' ? p.s : `<${p.k}:${p.s}>`)).join('');

describe('the line a question becomes', () => {
  it('cuts a sentence at its blanks and keeps the word to use beside the blank', () => {
    expect(str(gapParts('Ich ___ (trinken) gern Tee.'))).toBe('Ich [ ]<hint:trinken> gern Tee.');
    expect(tailNote('Ich sehe ___ Mann.（jeder，每个）')).toEqual({ line: 'Ich sehe ___ Mann.', note: 'jeder，每个' });
    expect(tailNote('Er ___（trinken）').note).toBe(''); // a note right after the blank is the blank's own hint
  });

  it('types into the sentence, its Chinese right under it', () => {
    const a = askLine(q({ prompt: '打出空里的词 · 我喝茶。', focus: 'Ich trinke ___.', answer: 'Tee', clozeZh: '我喝茶。', full: 'Ich trinke Tee.' }));
    expect(str(a.parts)).toBe('Ich trinke [ ].');
    expect(a.mode).toBe('gap');
    expect(a.under[0]).toBe('我喝茶。');
  });

  it('a German definition stands where the Chinese line would, not in the task', () => {
    const a = askLine(q({ prompt: '句中默写：看释义，打出空里的词 · 释义：heißes Getränk', focus: 'Ich trinke ___.', answer: 'Tee', defDe: 'heißes Getränk', zhHidden: '我喝茶。', clozeZh: '我喝茶。' }));
    expect(a.task).toBe('句中默写：看释义，打出空里的词');
    expect(a.under).toEqual(['heißes Getränk']);
  });

  it('puts the article where it belongs, and never colours the question', () => {
    const a = askLine(q({ type: 'article', prompt: '选冠词', focus: 'Wasser', options: ['der', 'die', 'das'], answer: 'das' }));
    expect(str(a.parts)).toBe('[ ] Wasser');
    expect(a.mode).toBe('options');
    expect(a.parts.every((p) => p.k === 'gap' || p.k === 'text')).toBe(true);
  });

  it('asks for the plural and for a verb form in one line each', () => {
    expect(str(askLine(q({ type: 'plural', prompt: '写出复数（带 die）', focus: 'das Zimmer → die …', answer: 'Zimmer' })).parts)).toBe('das Zimmer → die [ ]');
    expect(str(askLine(q({ type: 'conj', prompt: '变位', focus: 'du … (trinken)', answer: 'trinkst' })).parts)).toBe('du [ ]<hint:trinken>');
  });

  it('marks the asked word in the sentence that was heard', () => {
    expect(str(markWord('Ich trinke Tee.', 'trinken')!)).toBe('Ich <mark:trinke> Tee.');
    expect(markWord('Guten Tag!', 'trinken')).toBeNull();
  });

  it('every kind of question the fights make has something to look at, and one answer for each blank', () => {
    const rng = makeRng(8);
    let n = 0;
    for (const lvl of [3, 8, 14, 22, 34]) {
      for (const w of WORDS.filter((x) => x.lvl <= lvl).filter((_, i) => i % 37 === 0).slice(0, 25)) {
        const s = newGame('T', 'student');
        s.level = lvl;
        s.hp = maxHp(s);
        s.words[w.id] = { stage: 2, due: 0, firstSeen: 1, lastSeen: 1, relapse: 0, correct: 3, wrong: 0, read: 1, write: 1 } as never;
        const b = startBattle(s, w, rng);
        const x = makeQuestion(s, b, 'attack', rng);
        const a = askLine(x);
        n++;
        expect(a.parts.length + a.under.length + (x.gram?.passage ? 1 : 0), JSON.stringify(x).slice(0, 200)).toBeGreaterThan(0);
        expect(a.gaps).toBe(a.parts.filter((p) => p.k === 'gap').length);
        if (a.mode === 'gap') expect(blankAnswers(a.parts, x.answer!, x.full ?? x.gram?.full)).toHaveLength(a.gaps);
      }
    }
    expect(n).toBeGreaterThan(80);
  });
});

describe('the line once it is answered', () => {
  const blank = q({ prompt: '打出空里的词', focus: 'Wie hoch ist ___ für die Wohnung?', answer: 'die Miete', full: 'Wie hoch ist die Miete für die Wohnung?' });

  it('right: the word stays in its place, nothing else is said', () => {
    const d = doneLine(blank, askLine(blank), true, ['die Miete'], 'die Miete');
    expect(str(d.parts)).toBe('Wie hoch ist <ok:die Miete> für die Wohnung?');
    expect(d.mine).toEqual([]);
  });

  it('wrong: the right sentence is the big line, the changed word is marked, yours is the small one', () => {
    const d = doneLine(blank, askLine(blank), false, ['der Miete'], 'die Miete');
    expect(str(d.parts)).toBe('Wie hoch ist <fix:die> Miete für die Wohnung?');
    expect(str(d.mine)).toBe('<bad:der> Miete');
  });

  it('empty: the whole answer is marked and there is nothing of yours to show', () => {
    const d = doneLine(blank, askLine(blank), false, [''], 'die Miete');
    expect(str(d.parts)).toBe('Wie hoch ist <fix:die Miete> für die Wohnung?');
    expect(d.mine).toEqual([]);
  });

  it('underlines the one letter that was off', () => {
    const d = markDiff('die Tochter', 'die Tochtar');
    const fix = d.right.find((p) => p.k === 'fix')!;
    expect(fix.s.slice(...fix.at!)).toBe('e');
    expect(str(d.mine)).toBe('die <bad:Tochtar>');
  });

  it('a moved word is one mark, not a red line from there on', () => {
    const d = markDiff('Heute gehe ich nach Hause.', 'Heute ich gehe nach Hause.');
    expect(d.right.filter((p) => p.k === 'fix')).toHaveLength(1);
    expect(d.mine.filter((p) => p.k === 'bad')).toHaveLength(1);
  });

  it('the notes under it do not repeat what the big line already says', () => {
    const shown = 'Wie hoch ist die Miete für die Wohnung?';
    expect(whyNotes(blank, ['没有作答', '正确答案：die Miete', '原句：Wie hoch ist die Miete für die Wohnung?', '冠词应该是 die（阴性）'], shown)).toEqual(['冠词应该是 die（阴性）']);
  });
});

describe('sizes', () => {
  it('a blank tells nothing about its answer and grows with what is typed', () => {
    expect(gapWidth('', 44, 1)).toBe(240);
    expect(gapWidth('', 44, 2)).toBe(211);
    expect(gapWidth('Geschwindigkeitsbegrenzung', 44, 1)).toBeGreaterThan(600);
  });

  it('a long sentence gets a smaller size or a second line, never less than the smallest step', () => {
    const w = 900;
    expect(fitLine(ems('Ich trinke Tee.'), 0, w, 160)).toBe(LINE_STEPS[0]);
    const long = ems('Die Geschwindigkeitsbegrenzung gilt auf dieser Strecke auch am Wochenende und in der Nacht.');
    expect(fitLine(long, 0, w, 160)).toBeLessThan(LINE_STEPS[0]);
    expect(fitLine(long * 4, 0, w, 60)).toBe(LINE_STEPS[LINE_STEPS.length - 1]);
  });
});

describe('改一次: where an answer is off, not what belongs there', () => {
  const off = (right: string | string[], typed: string) => whereOff([right].flat(), typed).map((p) => (p.k === 'off' ? `[${p.s}]` : p.s)).join('');
  it('marks letters in a word that is nearly right, else the whole word', () => {
    expect(off('die Fahrkarte', 'die Fahrkate')).toBe('die Fahrka[‸]te');
    expect(off('Straße', 'Strase')).toBe('Stra[s]e');
    expect(off('schön', 'schon')).toBe('sch[o]n');
    expect(off('ausgestiegen', 'ausgesteigen')).toBe('ausgest[ei]gen');
    expect(off('der Bahnhof', 'das Bahnhoff')).toBe('[das] Bahnhof[f]');
    expect(off('Kaffee', 'Tee')).toBe('[Tee]');
    expect(off('die Fahrkarte', 'Fahrkarte')).toBe('[‸] Fahrkarte');
  });

  it('ae, ss, case, points and zuhause are no mistakes', () => {
    for (const [a, b] of [['der Käse', 'der kaese'], ['Straße', 'Strasse'], ['Ich gehe heute ins Kino.', 'ich gehe heute ins kino'], ['Ich bleibe zu Hause.', 'Ich bleibe zuhause']]) expect(off(a, b)).toBe(b);
  });

  it('a sentence: the word that is wrong, one that is missing, one too many', () => {
    expect(off('Ich möchte einen Kaffee.', 'Ich möchte ein Kaffee.')).toBe('Ich möchte [ein] Kaffee.');
    expect(off('Ich gehe heute ins Kino.', 'Ich heute gehe ins Kino.')).toBe('Ich [‸] heute [gehe] ins Kino.');
    expect(off('Ich gehe ins Kino.', 'Ich gehe Kino.')).toBe('Ich gehe [‸] Kino.');
  });

  it('takes the closest of several right answers, blank by blank, without the words that are on the paper', () => {
    expect(off(['die Risiken', 'die Risikos'], 'die Risiko')).toBe('die Risiko[‸]');
    const at = (x: Partial<Question>, ...typed: string[]) => offLine(q(x), typed).map((p) => (p.k === 'off' ? `[${p.s}]` : p.s)).join('');
    expect(at({ type: 'conj', focus: 'du … (nehmen)', answer: 'nimmst' }, 'du nimst')).toBe('nim[‸]st');
    expect(at({ focus: 'Du ___ müde ___.', answer: 'siehst … aus', full: 'Du siehst müde aus.' }, 'sehst', 'aus')).toBe('s[‸]ehst … aus');
    expect(at({ focus: 'Ich esse ___.', answer: 'einen Apfel', full: 'Ich esse einen Apfel.' }, 'Ich esse ein Apfel')).toBe('[ein] Apfel');
  });

  it('never says the right answer', () => {
    for (const [a, b] of [['die Fahrkarte', 'der Zug'], ['Kaffee', ''], ['ausgestiegen', 'steigen']]) {
      const shown = whereOff([a], b).map((p) => p.s).join('');
      expect(shown.replace(/[‸ ]/g, '')).toBe(b.replace(/ /g, ''));
    }
  });
});

describe('只听, 影读: what was only heard stands on the paper once it is answered', () => {
  it('the word in its blank', () => {
    const x = q({ byEar: true, listen: 'Ich suche … mmh … .', focus: '🔊 …', answer: 'den Koffer', full: 'Ich suche den Koffer.', clozeZh: '我在找箱子。' });
    expect(askLine(x).parts.map((p) => p.k)).toEqual(['sound']);
    expect(askLine(x).under).toEqual([]);
    expect(askLine(x).mode).toBe('line');
    expect(str(askLine(onPaper(x)).parts)).toBe('Ich suche [ ].');
    expect(str(doneLine(onPaper(x), askLine(onPaper(x)), true, ['den Koffer'], 'den Koffer').parts)).toBe('Ich suche <ok:den Koffer>.');
  });
  it('the whole sentence', () => {
    const x = q({ type: 'sentence', extra: 'shadow', listen: 'Ich suche den Koffer.', focus: '🔊 …', answer: 'Ich suche den Koffer.', full: 'Ich suche den Koffer.' });
    expect(str(askLine(onPaper(x)).parts)).toBe('Ich suche den Koffer.');
  });
});
