// kein 和 mein / dein 用真句子出题 (1.0.110). Until 1.0.109 these two swapped the article of any sentence: «Du kannst die
// Rolltreppe oder deinen Lift nehmen.», «Alle Vögel haben keinen Schnabel.», with the Chinese of the sentence before the
// swap. Now only sentences that were written with kein / mein / dein are asked, so the German and its Chinese agree.
//
// The noun behind the blank is looked up in the word list (nouns.ts): its gender and number have to fit the form in the
// sentence, and the case decides from which level on the question comes. A noun that looks the same in the plural (der
// Koffer, die Koffer) takes both forms where both make sense: Ich packe meinen Koffer / meine Koffer.

import { CONFIG } from '../config';
import type { Word } from '../types';
import type { Many } from './auto';
import { exampleLines, LINE_LV } from './lines';
import { EIN_END, nounNote, nounSlot, twin, type NounSlot } from './nouns';
import type { GramTask } from './task';
import { KEIN_EX } from '../../data/grammar/a1';

export interface DetSlot extends NounSlot {
  /** Where the determiner starts, and the form that stands there. */
  at: number;
  form: string;
  stem: string;
  noun: string;
  /** The other number is right as well (meinen Koffer / meine Koffer). */
  also: string | null;
}

/** Das Bad hat kein Fenster: what somebody hasn't got is the object (but Am Sonntag hat meine Tante Zeit). */
const HAS_NO = /[A-Za-zÄÖÜäöüß]+ (hat|haben|hatte|hatten)( (noch|aber|hier|jetzt|heute))?\s*$/;

/** Every kein / mein / dein … in the sentence whose noun is known and fits the form. */
export function detSlots(de: string, stems: string[]): DetSlot[] {
  const out: DetSlot[] = [];
  const any = stems.map((x) => `[${x[0].toUpperCase()}${x[0]}]${x.slice(1)}`).join('|');
  const re = new RegExp(`(^|[\\s„"(])(${any})(e|en|em|er|es)?((?: [a-zäöüß]+(?:e|en|em|er|es)){0,2}) ([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+)`, 'g');
  for (const m of de.matchAll(re)) {
    const adjectives = m[4] !== '';
    const noun = m[5];
    const at = m.index! + m[1].length;
    const stem = m[2].toLowerCase();
    const end = m[3] ?? '';
    const before = de.slice(0, at);
    // «Ich meine Tom.» is the verb.
    if (stem === 'mein' && end === 'e' && /(^|[\s,.!?])ich\s*$/i.test(before)) continue;
    const found = nounSlot(EIN_END, end, noun, before, de.slice(m.index! + m[0].length));
    if (!found) continue;
    const x = stem === 'kein' && !found.c && HAS_NO.test(before) ? { ...found, c: 'acc' as const } : found;
    // The same letters in the other number. An adjective in between can settle it (mein neues Zimmer, meine neuen Zimmer).
    const t = twin(x, noun);
    const settled = adjectives && (x.g === 'n' || t?.g === 'n') && x.c !== 'dat' && x.c !== 'gen';
    let also: string | null = null;
    if (t && !settled && x.c !== 'nom') {
      if (x.c) also = t.cases.includes(x.c) ? `${m[2]}${EIN_END[t.g][x.c]}` : null;
      else if (t.cases.some((c) => c === 'nom' || c === 'acc')) continue; // subject or object, one or many: the sentence would have to say
    }
    out.push({ ...x, at, form: `${m[2]}${end}`, stem, noun, also: also === `${m[2]}${end}` ? null : also });
  }
  return out;
}

/** The level a case opens at: the dative with the 格 phase, the genitive with its own grammar. */
export const caseOpen = (c: NounSlot['c'], level: number) => (c === 'gen' ? level >= LINE_LV.genitive! : c === 'dat' ? level >= CONFIG.phase.datFrom : true);

function detTasks(w: Word, level: number, lines: Array<{ de: string; zh: string }>, stems: string[], make: (x: DetSlot, de: string, zh: string) => GramTask): GramTask[] {
  const own: GramTask[] = [];
  const other: GramTask[] = [];
  for (const { de, zh } of lines)
    for (const x of detSlots(de, stems)) if (caseOpen(x.c, level)) (x.w.id === w.id ? own : other).push(make(x, de, zh));
  return own.length ? own : other;
}

/** «German|中文» rows written by hand. */
const handLines = (rows: string[] = []) => rows.map((x) => ({ de: x.split('|')[0], zh: x.split('|')[1] }));

const blankAt = (de: string, x: DetSlot) => `${de.slice(0, x.at)}___${de.slice(x.at + x.form.length)}`;
const both = (x: DetSlot, de: string) => (x.also ? { alts: [x.also], altNote: `单数、复数都说得通。原句：${de}` } : {});

/** 否定 kein (5 级). */
export const keinAll: Many = (w, level) =>
  detTasks(w, level, [...exampleLines(w), ...handLines(KEIN_EX[w.de])], ['kein'], (x, de, zh) => ({
    sys: 'kein',
    prompt: `否定 kein：填 kein 的形式 · ${zh}`,
    focus: `${blankAt(de, x)}（kein${nounNote(x, x.noun, w)}）`,
    answer: x.form,
    ...both(x, de),
    tier: 1,
    rule: 'kein 跟 ein 一样变：ein → kein，eine → keine，einen → keinen，einem → keinem（复数也用 keine）',
    full: de,
    zh,
    wordId: w.id,
  }));

/** 物主冠词 mein / dein (6 级). */
export const meinAll: Many = (w, level) =>
  detTasks(w, level, exampleLines(w), ['mein', 'dein'], (x, de, zh) => {
    const whose = x.stem === 'mein' ? '我的' : '你的';
    return {
      sys: 'mein',
      prompt: `物主冠词：用「${whose}」（${x.stem}）填空，词尾跟 ein 一样变 · ${zh}`,
      focus: `${blankAt(de, x)}（${whose}${nounNote(x, x.noun, w)}）`,
      answer: x.form,
      ...both(x, de),
      tier: 1,
      rule: `${x.stem} 的词尾和 ein 一样：${x.stem} / ${x.stem}e / ${x.stem}en / ${x.stem}em / ${x.stem}er`,
      full: de,
      zh,
      wordId: w.id,
    };
  });

/** 星位试炼「第四格」: kein / mein questions whose noun is surely an accusative. */
export const accDetAll: Many = (w, level) =>
  [keinAll, meinAll].flatMap((f) => f(w, level)).filter((t) => {
    const x = detSlots(t.full!, ['kein', 'mein', 'dein']).find((y) => blankAt(t.full!, y) === t.focus.replace(/（[^（）]*）$/, ''));
    return x?.c === 'acc';
  });
