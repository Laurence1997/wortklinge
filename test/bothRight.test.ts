// 两种都对 (1.0.111): a noun with two right articles (der / das Laptop) or two right plurals (Risiken / Risikos), and an
// adjective that only exists with an ending (letzte): whatever a dictionary calls right counts wherever it is asked for.
import { describe, expect, it } from 'vitest';
import { articlesOf, bothArticles, bothPlurals, ENDING_ONLY, gendersOf, likeAdjective, pluralsOf, variantsOf } from '../src/core/bothRight';
import { caseArticles } from '../src/core/breakthrough';
import { EXAMPLES, parse, pluralSlot, slotCase } from '../src/core/cloze';
import { affinityMatch, gradeQuestion, phasePair, phaseRight, startBattle, type Battle, type Question } from '../src/core/combat';
import { formSlip, typedSlip } from '../src/core/formSlip';
import { gradeMoechte, gradeTyped, normalize } from '../src/core/grading';
import { genderHint, ruleStats, GENDER_RULES } from '../src/core/genderRules';
import { GRAM_CFG } from '../src/core/gram/hook';
import { gradeGram, type GramTask } from '../src/core/gram/task';
import { checkJournal, findUse } from '../src/core/journal';
import { colourLine, nounParts } from '../src/core/nounPhrase';
import { pluralInSlot } from '../src/core/reviewCloze';
import { makeRng } from '../src/core/rng';
import { gradeSentence } from '../src/core/sentence';
import { asUsed, otherWording, slotAlts } from '../src/core/slotAlt';
import { STAR_IDS, starPool } from '../src/core/stars';
import { gradeStorm, stormForms } from '../src/core/storm';
import { gradeLink, gradeSlot } from '../src/core/writing';
import { newGame, type GameState } from '../src/core/state';
import type { Word } from '../src/core/types';
import { boss2Questions } from '../src/data/boss2';
import { genderOf, objForms, WORDS } from '../src/data/words';

GRAM_CFG.chance = 0;
const T0 = new Date('2026-12-24T10:00:00').getTime();
const noun = (de: string): Word => WORDS.find((w) => w.pos === 'n' && w.de === de)!;
const word = (de: string): Word => WORDS.find((w) => w.de === de)!;
const at = (line: string) => parse(`${line}|x`)!;
/** The other right fillings of a slot. */
const others = (de: string, line: string) => slotAlts(noun(de), at(line)).map((x) => x.blank);
function fight(de: string, level = 40): { s: GameState; b: Battle } {
  const s = newGame('T', 'student', T0);
  s.level = level;
  return { s, b: startBattle(s, noun(de), makeRng(1)) };
}
const cloze = (line: string): Question => {
  const p = at(line);
  return { type: 'cloze', prompt: '', focus: `${p.before}___${p.after}`, answer: p.blank, full: `${p.before}${p.blank}${p.after}` };
};

describe('the word list', () => {
  it('holds the articles and plurals, the one we show first', () => {
    expect(articlesOf(noun('Laptop'))).toEqual(['der', 'das']);
    expect(gendersOf(noun('Laptop'))).toEqual(['m', 'n']);
    expect(articlesOf(noun('Tisch'))).toEqual(['der']);
    expect(pluralsOf(noun('Risiko'))).toEqual(['Risiken', 'Risikos']);
    expect(pluralsOf(noun('Milch'))).toEqual([]);
    expect(bothArticles(noun('Laptop'))).toBe('der / das Laptop 都对');
    expect(bothArticles(noun('Bekannte'))).toBe('说男的用 der Bekannte，说女的用 die Bekannte');
    expect(bothPlurals(noun('Risiko'))).toBe('复数 die Risiken / Risikos 都对');
    expect(variantsOf(noun('Laptop')).map((w) => w.art)).toEqual(['das']);
    expect(variantsOf(noun('Risiko')).map((w) => w.pl)).toEqual(['Risikos']);
  });

  it('never repeats a form', () => {
    for (const w of WORDS) {
      expect(new Set(articlesOf(w)).size, w.de).toBe(articlesOf(w).length);
      expect(new Set(pluralsOf(w)).size, w.de).toBe(pluralsOf(w).length);
    }
  });

  it('nouns made from adjectives take both articles', () => {
    for (const de of ['Bekannte', 'Verletzte', 'Erwachsene', 'Vorsitzende', 'Vorgesetzte', 'Angehörige', 'Geliebte']) {
      expect(likeAdjective(noun(de)), de).toBe(true);
      expect([...articlesOf(noun(de))].sort(), de).toEqual(['der', 'die']);
    }
    // The woman has a word of her own (die Beamtin); der Kunde is no adjective.
    expect(articlesOf(noun('Beamte'))).toEqual(['der']);
    expect(likeAdjective(noun('Kunde'))).toBe(false);
  });

  it('an example shows the article we show first, or one of a person who is a woman', () => {
    // «Er benutzt im Internet ein Alias.» under the headline der Alias would teach two things at once.
    const bad: string[] = [];
    for (const w of WORDS.filter((x) => x.art2 && !likeAdjective(x)))
      for (const p of (EXAMPLES[w.id] ?? []).map(parse)) {
        if (!p) continue;
        for (const x of slotAlts(w, p)) if (x.g === genderOf(w)) bad.push(`${w.de}: ${p.before}{${p.blank}}${p.after}`);
      }
    expect(bad).toEqual([]);
  });
});

describe('writing the word', () => {
  it('takes either article and says that both are right', () => {
    const v = gradeTyped('das Laptop', noun('Laptop'), true);
    expect(v.ok).toBe(true);
    expect(v.notes).toContain('der / das Laptop 都对');
    expect(gradeTyped('der Laptop', noun('Laptop'), true)).toMatchObject({ ok: true, notes: [] });
    expect(gradeTyped('die Laptop', noun('Laptop'), true).ok).toBe(false);
    expect(gradeTyped('der Vorsitzende', noun('Vorsitzende'), true).ok).toBe(true);
    expect(typedSlip('das Laptop', noun('Laptop'), true)).toBeNull();
  });

  it('takes any ending of a word that has none of its own', () => {
    for (const de of ENDING_ONLY) {
      const w = word(de);
      const stem = de.replace(/e$/, '');
      for (const x of [de, stem, `${stem}er`, `${stem}en`, `${stem}es`]) expect(gradeTyped(x, w, false).ok, `${x} for ${de}`).toBe(true);
    }
    expect(gradeTyped('letze', word('letzte'), false).ok).toBe(false);
    expect(gradeTyped('kleiner', word('klein'), false).ok).toBe(false);
  });
});

describe('the other right fillings of a gap', () => {
  it('decline like the one that stands there', () => {
    expect(others('Laptop', 'Ich habe {einen Laptop}.')).toEqual(['ein Laptop']);
    expect(others('Laptop', 'Wo ist {mein Laptop}?')).toEqual([]); // the same words
    expect(others('Laptop', 'Wo ist {mein neuer Laptop}?')).toEqual(['mein neues Laptop']);
    expect(others('Laptop', 'Wie viel kostet {dieser Laptop}?')).toEqual(['dieses Laptop']);
    expect(others('Safe', '{Der Safe} war geöffnet.')).toEqual(['Das Safe']);
    expect(others('Safe', 'Jemand hat das Geld aus {dem Safe} genommen.')).toEqual([]);
    expect(others('Cola', 'Ich trinke {eine Cola}.')).toEqual(['ein Cola']);
    expect(others('Risiko', '{Die Risiken} sind groß.')).toEqual(['Die Risikos']);
    expect(others('Risiko', 'Ich kenne {das Risiko}.')).toEqual([]);
  });

  it('a person can be a man or a woman, unless the sentence says which', () => {
    expect(others('Bekannte', 'Ich habe über {einen Bekannten} eine Wohnung gefunden.')).toEqual(['eine Bekannte']);
    expect(others('Vorsitzende', '{Die Vorsitzende} des Vereins hat eingeladen.')).toEqual(['Der Vorsitzende']);
    expect(others('Vorsitzende', '{Der Vorsitzende} sagte, er komme später.')).toEqual([]);
    expect(others('Angehörige', 'Meine Gedanken sind bei {den Angehörigen} der Opfer.')).toEqual([]); // many
  });

  it('knows no other form for a noun that has none', () => {
    expect(others('Tisch', '{Der Tisch} ist neu.')).toEqual([]);
  });

  it('gives nothing back that already stands there, for any example of the list', () => {
    let n = 0;
    for (const w of WORDS.filter((x) => x.art2 || x.pl2))
      for (const p of (EXAMPLES[w.id] ?? []).map(parse)) {
        if (!p) continue;
        const alts = slotAlts(w, p);
        n += alts.length;
        for (const x of alts) {
          expect(x.blank, `${w.de}: ${p.blank}`).not.toBe(p.blank);
          expect(x.blank.split(' ').length, `${w.de}: ${p.blank} → ${x.blank}`).toBe(p.blank.trim().split(/\s+/).length);
          // The same case (ein Joghurt looks the same in the first and the fourth: either name will do).
          const c = (v: Word, blank: string) => slotCase(v, { ...p, blank })?.replace('nom', 'acc');
          if (!likeAdjective(w)) expect(c(x.w, x.blank), `${w.de}: ${p.before}{${x.blank}}${p.after}`).toBe(c(w, p.blank));
        }
      }
    expect(n).toBeGreaterThan(80);
  });
});

describe('a whole sentence', () => {
  it('is right with the other article or plural', () => {
    expect(otherWording('Der Laptop ist neu.', 'Das Laptop ist neu.')).toBe('der / das Laptop 都对');
    expect(otherWording('Ich lege das Geld in den Safe.', 'Ich lege das Geld ins Safe.')).toBeTruthy();
    expect(otherWording('Die Risiken sind groß.', 'die risikos sind gross')).toBe('复数 die Risiken / Risikos 都对');
  });
  it('but not with any other change', () => {
    expect(otherWording('Der Laptop ist neu.', 'Die Laptop ist neu.')).toBeNull();
    expect(otherWording('Der Laptop ist neu.', 'Das Laptop ist alt.')).toBeNull();
    expect(otherWording('Der Tisch ist neu.', 'Das Tisch ist neu.')).toBeNull();
    expect(otherWording('Ich lege das Geld in den Safe.', 'Ich lege das Geld in dem Safe.')).toBeNull();
  });
});

describe('battle', () => {
  it('the stance: both articles hit', () => {
    const { s, b } = fight('Laptop');
    b.intent = { ...b.intent!, caseArt: undefined };
    expect(phasePair(b)).toEqual(['der', 'das']);
    b.phase = 'das';
    expect(phaseRight(b)).toBe(true);
    b.phase = 'die';
    expect(phaseRight(b)).toBe(false);
    expect(affinityMatch(s, b)).toBe(false);
  });

  it('the stance in a sentence: den and einen, das and ein', () => {
    const { b } = fight('Laptop');
    b.intent = { ...b.intent!, caseArt: 'einen', full: 'Ich habe einen Laptop.' };
    expect([...phasePair(b)].sort()).toEqual(['das', 'den', 'ein', 'einen', 'kein', 'keinen']);
  });

  it('der, die or das: the other right one counts and says why', () => {
    const { s, b } = fight('Laptop');
    const q: Question = { type: 'article', prompt: '', focus: 'Laptop', options: ['der', 'die', 'das'], answer: 'der', alts: ['das'] };
    expect(gradeQuestion(s, b, q, 'das')).toMatchObject({ ok: true, notes: ['der / das Laptop 都对'] });
    expect(gradeQuestion(s, b, q, 'der')).toMatchObject({ ok: true, notes: [] });
    expect(gradeQuestion(s, b, q, 'die').ok).toBe(false);
  });

  it('a gap', () => {
    const { s, b } = fight('Laptop');
    const v = gradeQuestion(s, b, cloze('Ich habe {einen Laptop}.'), 'ein Laptop');
    expect(v.ok).toBe(true);
    expect(v.notes.join()).toContain('你写的也对。原句是 einen Laptop（der / das Laptop 都对）');
    expect(gradeQuestion(s, b, cloze('Ich habe {einen Laptop}.'), 'eine Laptop').ok).toBe(false);
    expect(gradeQuestion(s, b, cloze('Ich habe {einen Laptop}.'), 'der Laptop').ok).toBe(false);
  });

  it('a gap takes every other right filling, whatever the example of the list', () => {
    const s = newGame('T', 'student', T0);
    s.level = 200;
    let arts = 0;
    let pls = 0;
    for (const w of WORDS.filter((x) => (x.art2 || x.pl2) && !x.plOnly)) {
      const b = startBattle(s, w, makeRng(1));
      for (const p of (EXAMPLES[w.id] ?? []).map(parse)) {
        if (!p) continue;
        const q: Question = { type: 'cloze', prompt: '', focus: `${p.before}___${p.after}`, answer: p.blank, full: `${p.before}${p.blank}${p.after}` };
        for (const x of slotAlts(w, p)) {
          const v = gradeQuestion(s, b, q, x.blank);
          expect(v.ok, `${p.before}{${x.blank}}${p.after}`).toBe(true);
          expect(v.notes.join(), x.blank).toContain(`原句是 ${p.blank}（${x.g ? bothArticles(w) : bothPlurals(w)}）`);
          if (x.g) arts++;
          else pls++;
        }
      }
    }
    expect(arts).toBeGreaterThan(30);
    expect(pls).toBeGreaterThan(15);
  });

  it('the plural, and a whole sentence', () => {
    const { s, b } = fight('Risiko');
    const q: Question = { type: 'plural', prompt: '', focus: '', answer: 'Risiken', alts: ['Risikos'] };
    expect(gradeQuestion(s, b, q, 'die Risikos')).toMatchObject({ ok: true });
    expect(gradeQuestion(s, b, q, 'die Risikos').notes.join()).toContain('复数 die Risiken / Risikos 都对');
    expect(gradeQuestion(s, b, q, 'die Risiko').ok).toBe(false);
    const l = fight('Laptop');
    const w: Question = { type: 'sentence', prompt: '', focus: '我的新笔记本在哪儿？', answer: 'Wo ist mein neuer Laptop?' };
    expect(gradeQuestion(l.s, l.b, w, 'Wo ist mein neues Laptop?').ok).toBe(true);
    expect(gradeQuestion(l.s, l.b, w, 'Wo ist mein neue Laptop?').ok).toBe(false);
  });

  it('«Ich möchte …», with one noun and with two', () => {
    for (const x of ['Ich möchte einen Joghurt.', 'Ich möchte ein Joghurt.']) {
      expect(gradeSentence(x, noun('Joghurt'), 'moechte').ok, x).toBe(true);
      expect(gradeMoechte(x, WORDS.filter((w) => w.moechte)).ok, x).toBe(true);
    }
    expect(gradeSentence('Ich möchte eine Joghurt.', noun('Joghurt'), 'moechte').ok).toBe(false);
    const { s, b } = fight('Joghurt');
    const q: Question = { type: 'sentence', prompt: '', focus: '', frame: 'Ich möchte ___ und ___.', ult: ['einen Joghurt', 'eine Banane'], ultAlts: [['ein Joghurt'], []], answer: 'Ich möchte einen Joghurt und eine Banane.' };
    gradeQuestion(s, b, q, 'ein Joghurt|eine Banane');
    expect(b.ultHits).toBe(2);
    gradeQuestion(s, b, q, 'eine Joghurt|eine Banane');
    expect(b.ultHits).toBe(1);
  });

  it('墨水风暴: every box takes both', () => {
    const w = noun('Laptop');
    const f = stormForms(60, w, true);
    const obj = f.find((x) => x.label.startsWith('Ich suche'))!;
    expect(obj.answer).toBe('den Laptop');
    expect(obj.alts).toEqual(['das Laptop']);
    const all = f.map((x) => x.alts?.[0] ?? x.answer).join('|');
    expect(gradeStorm(w, f, all).all).toBe(true);
    const pl = stormForms(60, noun('Risiko'), true).find((x) => x.label.startsWith('复数'))!;
    expect(pl).toMatchObject({ answer: 'die Risiken', alts: ['die Risikos'] });
  });
});

describe('the other judges', () => {
  const task = (x: Partial<GramTask>): GramTask => ({ sys: 'mein', prompt: '', focus: '', answer: '', tier: 1, rule: '', ...x }) as GramTask;

  it('grammar questions', () => {
    const adj = task({ sys: 'adj', focus: 'Ich brauche einen ___ Laptop.（neu）', answer: 'neuen', full: 'Ich brauche einen neuen Laptop.' });
    expect(gradeGram(adj, 'neuen').ok).toBe(true);
    expect(gradeGram(adj, 'neues').ok).toBe(false); // «einen neues Laptop» fits neither gender
    const mein = task({ focus: 'Ich suche ___ Laptop.（mein）', answer: 'meinen', full: 'Ich suche meinen Laptop.' });
    expect(gradeGram(mein, 'mein').ok).toBe(true);
    expect(gradeGram(mein, 'meine').ok).toBe(false);
    const no = task({ focus: 'Ich suche ___ Tisch.（mein）', answer: 'meinen', full: 'Ich suche meinen Tisch.' });
    expect(gradeGram(no, 'mein').ok).toBe(false);
  });

  it('review: the plural is one, whichever is written; a form of the other gender is no slip', () => {
    expect(pluralInSlot(noun('Risiko'), 'die Risikos')).toBe(true);
    expect(pluralInSlot(noun('Risiko'), 'das Risiko')).toBe(false);
    expect(pluralInSlot(noun('Joghurt'), 'einen Joghurt')).toBe(false);
    expect(formSlip({ type: 'cloze', focus: 'Ich habe ___.', answer: 'einen Laptop' }, 'dem Laptop', noun('Laptop'))).toBeTruthy();
  });

  it('the exam, the star trials, the boss of region 2', () => {
    expect(caseArticles(noun('Laptop'), 'acc')).toEqual(['den', 'einen', 'keinen', 'das', 'ein', 'kein']);
    expect(caseArticles(noun('Laptop'), 'dat')).toEqual(['dem', 'einem', 'keinem']);
    expect(caseArticles(noun('Tisch'), 'acc')).toEqual(['den', 'einen', 'keinen']);
    const s = newGame('T', 'student', T0);
    s.level = 60;
    for (const de of ['Laptop', 'Risiko']) s.words[noun(de).id] = { stage: 1, due: T0, firstSeen: T0, lastSeen: 0, relapse: 0, correct: 0, wrong: 0, read: 0 } as never;
    const pool = STAR_IDS.flatMap((id) => starPool(s, id, makeRng(1)));
    const lap = pool.find((t) => t.sys === 'article' && t.wordId === noun('Laptop').id)!;
    expect(['der', 'das', 'die'].map((x) => gradeGram(lap, x).ok)).toEqual([true, true, false]);
    const ris = pool.find((t) => t.sys === 'wordform' && t.wordId === noun('Risiko').id)!;
    expect(['die Risiken', 'Risikos', 'die Risiko'].map((x) => gradeGram(ris, x).ok)).toEqual([true, true, false]);
    const qs = Array.from({ length: 200 }, (_, i) => boss2Questions(makeRng(i), false)).flat();
    const price = qs.find((q) => q.id === 'price-joghurt')!;
    const cost = price.model.replace(/^Der Joghurt/, '');
    for (const x of ['Der', 'Das']) expect(price.accept.some((re) => re.test(normalize(`${x} Joghurt${cost}`))), x).toBe(true);
    expect(price.accept.some((re) => re.test(normalize(`Die Joghurt${cost}`)))).toBe(false);
    const pizza = qs.find((q) => q.id === 'count-pizza')!;
    for (const x of ['Pizzas', 'Pizzen']) expect(pizza.accept.some((re) => re.test(normalize(pizza.model.replace(/Pizza\w+|Pizzen/, x)))), x).toBe(true);
  });

  it('own texts: the other article is no mistake, the other plural and «ein Bekannter» count as used', () => {
    const lap = noun('Laptop');
    const hint = (t: string, w = lap) => checkJournal(t, [w]).map((x) => x.text).join('；');
    expect(hint('Ich habe ein Laptop gekauft. Das Laptop ist neu.')).toBe('');
    expect(hint('Ich habe eine Laptop gekauft. Es ist neu.')).toContain('Laptop 是阳性（der）或中性（das），前面不能用 eine');
    expect(findUse('Es gibt viele Risikos.', noun('Risiko'))).toEqual(['Risikos']);
    expect(findUse('Ein Bekannter hilft mir.', noun('Bekannte'))).toEqual(['Bekannter']);
    expect(findUse('Der Lehrer hilft mir.', noun('Lehre'))).toBeNull();
  });

  it('sentences of the finisher', () => {
    const t = { pattern: 'moechte', ask: '', askZh: '', frame: 'Ich möchte ___.', answer: 'Ich möchte einen Joghurt.' } as const;
    expect(gradeSlot('Ich möchte ein Joghurt.', t, [noun('Joghurt')], [], noun('Joghurt').id).ok).toBe(true);
    const link = { answer: 'Ich nehme den Laptop mit, weil ich arbeiten muss.' } as Parameters<typeof gradeLink>[1];
    expect(gradeLink('Ich nehme das Laptop mit, weil ich arbeiten muss.', link)).toBe(true);
    expect(gradeLink('Ich nehme die Laptop mit, weil ich arbeiten muss.', link)).toBe(false);
  });

  it('the gender rules call neither of two right articles an exception', () => {
    for (const w of WORDS.filter((x) => x.art2)) expect(genderHint(w)?.text ?? '', w.de).not.toContain('例外');
    for (const r of GENDER_RULES) for (const x of ruleStats(r).except) expect(articlesOf(noun(x.replace(/^(der|die|das) /, '')) ?? {}), `${r.id} ${x}`).not.toContain(r.art);
  });

  it('das Laptop is green, der Laptop blue', () => {
    const colour = (t: string) => nounParts(t, noun('Laptop')).map((x) => x.g).find(Boolean);
    expect(colour('der Laptop')).toBe('m');
    expect(colour('das Laptop')).toBe('n');
    expect(colour('den Laptop')).toBe('m');
  });

  it('every noun of two genders wears the colour of the article that was written', () => {
    const G = { der: 'm', die: 'f', das: 'n' } as const;
    for (const w of WORDS.filter((x) => x.art2 || likeAdjective(x))) {
      for (const a of articlesOf(w)) expect(nounParts(`${a} ${w.de}`, asUsed(w, `${a} ${w.de}`)).find((x) => x.g)?.g, `${a} ${w.de}`).toBe(G[a]);
      for (const p of (EXAMPLES[w.id] ?? []).map(parse)) {
        if (!p) continue;
        const full = p.before + p.blank + p.after;
        const colour = (blank: string) =>
          colourLine([{ s: p.before, done: false }, { s: blank, done: true }, { s: p.after, done: false }], asUsed(w, blank, full)).flat().find((x) => x.g)?.g;
        for (const x of slotAlts(w, p)) if (x.g) expect(colour(x.blank), `${p.before}{${x.blank}}${p.after}`).toBe(x.g);
        if (likeAdjective(w) && pluralSlot(w, p)) expect(colour(p.blank), full).toBe('pl');
      }
    }
    const said = (line: string, w: string) => colourLine(line.split(/[{}]/).map((s, i) => ({ s, done: i === 1 })), noun(w)).flat().find((x) => x.g)?.g;
    expect(said('Sie wurde zur {Vorsitzenden} ernannt.', 'Vorsitzende')).toBe('f');
    expect(said('Er ist {ein Bekannter} von mir.', 'Bekannte')).toBe('m');
    expect(said('Nur {Erwachsene} dürfen rein.', 'Erwachsene')).toBe('pl');
  });

  it('a noun of two genders still shows its own object form', () => {
    expect(objForms(noun('Laptop'))).toEqual(['Laptop']);
    expect(objForms(variantsOf(noun('Vorsitzende'))[0])).toEqual(['Vorsitzenden']);
  });
});
