// 界面减法版 (1.0.108): one German line per question, and the same line once it is answered (src/ui/battleLine.ts).
import { describe, expect, it } from 'vitest';
import { newGame, maxHp } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { makeQuestion, startBattle, type Question } from '../src/core/combat';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import { askLine, blankAnswers, doneLine, ems, fitLine, gapParts, gapWidth, genderOfText, LINE_STEPS, markDiff, markWord, nounParts, tailNote, whyNotes, type DonePart, type LinePart } from '../src/ui/battleLine';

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

describe('冠词颜色', () => {
  const zimmer = WORD_BY_ID['zimmer'], miete = WORD_BY_ID['miete'], tisch = WORD_BY_ID['tisch'];

  it('follows the noun: der, die, das, and the plural on its own', () => {
    expect(genderOfText('der Tisch', tisch)).toBe('m');
    expect(genderOfText('den Tisch', tisch)).toBe('m');
    expect(genderOfText('einer Miete', miete)).toBe('f');
    expect(genderOfText('das Zimmer', zimmer)).toBe('n');
    expect(genderOfText('die Tische', tisch)).toBe('pl');
  });

  it('a plural that looks like the singular is still the plural', () => {
    expect(zimmer.pl).toBe('Zimmer');
    expect(genderOfText('die Zimmer', zimmer)).toBe('pl');
    expect(genderOfText('zwei Zimmer', zimmer)).toBe('pl');
    expect(genderOfText('Zimmer', zimmer, '', true)).toBe('pl');
  });

  it('an article alone takes the colour of the noun behind it; other words have none', () => {
    expect(genderOfText('der', tisch, 'Der Tisch ist neu.')).toBe('m');
    expect(genderOfText('ist', tisch, 'Der Tisch ist neu.')).toBeNull();
    expect(genderOfText('trinke', WORDS.find((w) => w.pos === 'v')!)).toBeNull();
  });

  it('of a whole sentence only the noun and its article are coloured', () => {
    const cut = (x: string, w = tisch, inS = '', pl = false) => nounParts(x, w, inS, pl).map((p) => (p.g ? `<${p.g}:${p.s}>` : p.s)).join('');
    expect(cut('Die Zeit reicht für einen neuen Tisch.')).toBe('Die Zeit reicht für <m:einen neuen Tisch>.');
    expect(cut('Am Tisch sitzt die Frau.')).toBe('<m:Am Tisch> sitzt die Frau.');
    expect(cut('Das sind zwei Zimmer!', zimmer)).toBe('Das sind <pl:zwei Zimmer>!');
    expect(cut('Ja, Tisch!')).toBe('Ja, <m:Tisch>!');
    expect(cut('den Tisch')).toBe('<m:den Tisch>');
    expect(cut('der', tisch, 'Der Tisch ist neu.')).toBe('<m:der>');
    expect(cut('Zimmer', zimmer, '', true)).toBe('<pl:Zimmer>');
    expect(cut('Das ist neu.')).toBe('Das ist neu.');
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
