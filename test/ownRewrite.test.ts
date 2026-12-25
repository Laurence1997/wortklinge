// 改写怪 only asks for sentences with its own word (Lucas 2026-12-25「单词怪只考自己句子里的语法」, src/core/gram/ownRewrite.ts).
// Most of them are built from the word's example sentences, so every single one is read again here.
import { describe, expect, it } from 'vitest';
import { personSlips, orderSlips } from '../src/core/finite';
import { exampleLines } from '../src/core/gram/lines';
import { ownRewrites } from '../src/core/gram/ownRewrite';
import { rwLevel, RW_KINDS } from '../src/core/gram/rewrite';
import { gradeGram, type GramTask } from '../src/core/gram/task';
import type { Word } from '../src/core/types';
import { REWRITES, RW_BANKS, type RwKind } from '../src/data/grammar/rewrites';
import { WORD_BY_ID, WORDS } from '../src/data/words';
import { hasWordIn } from './wordIn';

const words = WORDS.filter((w) => w.pos !== 'phr' && w.family !== 'truhe' && !w.tutorial);
const written = new Set([...Object.values(RW_BANKS).flatMap((b) => b.items.map((x) => x.ans)), ...REWRITES.map((r) => r.b2)]);
const source = (t: GramTask): string => t.focus.replace(/[„“]/g, '');
const add = (t: GramTask): string => /「(.+?)」/.exec(t.prompt)?.[1] ?? '';
/** The words of a sentence, in no order. */
const bag = (x: string): string => x.toLowerCase().replace(/[.!?,]/g, '').split(' ').sort().join(' ');

const all: Array<[Word, RwKind, GramTask]> = words.flatMap((w) => [...ownRewrites(w)].flatMap(([k, ts]) => ts.map((t): [Word, RwKind, GramTask] => [w, k, t])));
const built = all.filter(([, , t]) => !written.has(t.answer));
/** Which of them fail, the first few printed. */
const failing = (xs: typeof all, ok: (w: Word, k: RwKind, t: GramTask) => boolean): string[] => xs.filter((x) => !ok(...x)).slice(0, 12).map(([w, k, t]) => `${w.id} ${k}: ${source(t)} → ${t.answer}`);

/** The rewrites of one word, as «source [what to add] → answer». */
const of = (id: string, k: RwKind): string[] => (ownRewrites(WORD_BY_ID[id]).get(k) ?? []).map((t) => `${source(t)}${k === 'front' || k === 'modal' ? ` [${add(t)}]` : ''} → ${t.answer}`);

describe('改写怪只问带自己这个词的句子', () => {
  it('every sentence has the word in it, before or after the change', () => {
    expect(failing(all, (w, _k, t) => hasWordIn(t.answer, w) || hasWordIn(source(t), w))).toEqual([]);
  });

  it('the answer is right, the sentence as it stands is not', () => {
    expect(failing(all, (_w, _k, t) => gradeGram(t, t.answer).ok && !gradeGram(t, source(t)).ok)).toEqual([]);
  });

  it('what the player writes is the example itself; 放句首 has the same words in another order', () => {
    expect(failing(built, (w, k, t) => {
      const mine = exampleLines(w).map((x) => x.de);
      return mine.includes(t.answer) || (k === 'front' && mine.includes(source(t)) && bag(source(t)) === bag(t.answer) && t.answer.toLowerCase().startsWith(add(t).toLowerCase()));
    })).toEqual([]);
  });

  it('no verb of the wrong person or in the wrong place, no gap, no Chinese in the German', () => {
    expect(failing(built, (_w, _k, t) => [source(t), t.answer].every((x) => !personSlips(x).length && !orderSlips(x).length && !/ {2}| \.|[_\u4e00-\u9fff]/.test(x)) && /[\u4e00-\u9fff]/.test(t.zh ?? ''))).toEqual([]);
  });

  it('a modal verb is gone from the sentence to rewrite; no past time is left beside a present verb', () => {
    expect(failing(built.filter(([, k]) => k === 'modal'), (_w, _k, t) => !/(?<![a-zäöüß])(k[aö]nn(st|en|t|te)?|m[uü]ss(t|en)?|will(st)?|wollen|soll(st|en|t)?|d[aü]rf(st|en|t)?|möchte(st|n|t)?)(?![a-zäöüß])/.test(source(t)))).toEqual([]);
    expect(failing(built.filter(([, k]) => k === 'perfekt'), (_w, _k, t) => !/(?<![a-zäöüß])(gestern|letzte[nsr]? |vor (?=[a-zäöü\d])|schon |früher |noch nicht)/.test(source(t)))).toEqual([]);
  });

  it('four words in ten have one, in every part of the game', () => {
    const has = (w: Word, lv = 200) => RW_KINDS.some((k) => rwLevel(k) <= lv && ownRewrites(w).has(k));
    expect(words.filter((w) => has(w)).length).toBeGreaterThan(2700);
    for (let r = 2; r <= 16; r++) {
      const mine = words.filter((w) => w.region === r);
      expect([r, mine.filter((w) => has(w, r * 10)).length / mine.length > 0.15]).toEqual([r, true]);
    }
  });

  it('some of them', () => {
    expect(of('besuchen', 'front').length + of('besuchen', 'perfekt').length).toBeGreaterThan(0);
    const some = all.map(([, , t]) => `${source(t)} → ${t.answer}`);
    for (const x of [
      'Wir treffen uns um halb acht vor dem Restaurant. → Um halb acht treffen wir uns vor dem Restaurant.',
      'Ihre Sendung wird morgen zwischen zehn und zwölf Uhr zugestellt. → Morgen wird Ihre Sendung zwischen zehn und zwölf Uhr zugestellt.',
      'Sie hat das Hemd gestern umgetauscht. → Gestern hat sie das Hemd umgetauscht.',
      'Ich lade dich am Samstag zu meinem Geburtstag ein. → Ich möchte dich am Samstag zu meinem Geburtstag einladen.',
      'Heute legen wir sechs Kilometer zurück. → Heute haben wir sechs Kilometer zurückgelegt.',
      'Auch ich reite auf einem Pferd. → Auch ich kann auf einem Pferd reiten.', // (ich, although «Ich» is not the first word)
      'Er wächst in einem schlechten Umfeld auf. → Er ist in einem schlechten Umfeld aufgewachsen.',
      'Sie studiert Medizin. Sie will später Kinderärztin werden. → Sie studiert Medizin, weil sie später Kinderärztin werden will.',
    ])
      expect(some).toContain(x);
  });

  it('what was taken out after reading them stays out', () => {
    const some = new Set(all.flatMap(([, , t]) => [source(t), t.answer]));
    for (const x of [
      'Seit September ist ihr Sohn sechs und geht in die Schule.', // the time of the second verb
      'Um eine Woche wurde die Party verschoben.', // by how much
      'Bis zehn konntest du mit zwei Jahren zählen.',
      'Am Tag nehme ich zwei Tabletten.', // two a day
      'Drei Meter lang war ihr Auto.',
      'Am ersten Sonntag ist der Eintritt ins Museum im Monat frei.', // one phrase
      'Den ganzen Abend macht diese perverse Idee kaputt.', // the object
      'Viele ihren Arbeitsplatz verlieren in letzter Zeit.', // two nouns for one subject
      'Vom nächsten Jahr tritt diese Vorschrift an in Kraft.',
      'Sie gehen uns nicht zwingen zu.', // the infinitive of zu, not of the modal
      'Letzte Woche schuldest du mir noch zehn Euro vom Kino.', // past time, present verb
      'Ich schaue mir das Video noch nicht an.',
      'Nach christlichem Glauben ersteht Jesus am dritten Tag auf.',
    ])
      expect([x, some.has(x)]).toEqual([x, false]);
  });
});
