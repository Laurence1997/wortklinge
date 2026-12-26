// 书写者「墨水风暴」(游戏设计 十 书写者, Lucas 2026-11-25 卡片 A): write 2–3 forms of the target monster's own word,
// one after another; the first wrong one stops the chain. Damage = attack × (1 + 0.5 × forms right), so short words
// don't lose out. All forms right counts as 会写 and can be the 归名 blow. Only forms the player has unlocked:
//   nouns: der Markt → die Märkte → Ich suche den Markt (accusative in a short frame); singular-only or plural-only
//          nouns swap the plural for the dative (mit dem …).
//   verbs: machen → er macht → hat gemacht (21+; before that the du form).
//   adjectives: the word → the phrase it has in its example (comparative from 41 once there is data).
//   anything else (phrases, question words): the word itself → its example phrase.
// Two forms before Lv21, three from Lv21.

import { CONFIG } from './config';
import { gendersOf, pluralsOf, variantsOf } from './bothRight';
import { gradeTyped, normalize, reflForm } from './grading';
import { EXAMPLES, parse } from './cloze';
import { slotAlts } from './slotAlt';
import { CONJ, subjectOf } from '../data/verbs';
import { PERFEKT } from '../data/perfekt';
import { fullForm, genderOf, objForms } from '../data/words';
import type { Word } from './types';
import { UNLOCK } from './unlocks';

export interface StormForm {
  /** What to write, in Chinese (the box label). */
  label: string;
  answer: string;
  /** Also right (den Spatz / den Spatzen, freut sich / freut, backt / bäckt). */
  alts?: string[];
  /** Graded like a dictionary entry with its article (the first noun form). */
  dict?: boolean;
}

const DEF: Record<'acc' | 'dat', Record<'m' | 'f' | 'n' | 'pl', string>> = {
  acc: { m: 'den', f: 'die', n: 'das', pl: 'die' },
  dat: { m: 'dem', f: 'der', n: 'dem', pl: 'den' },
};

/** Dative plural: -n only after -e, -el, -er (den Leuten, den Kindern); den Autos, den USA, den Spaghetti stay. */
export function datPlural(pl: string): string {
  return /e[lr]?$/.test(pl) ? `${pl}n` : pl;
}

const altsIf = (alts: string[]): Pick<StormForm, 'alts'> => (alts.length ? { alts } : {});

function examplePhrases(w: Word): StormForm[] {
  const out: StormForm[] = [];
  for (const line of EXAMPLES[w.id] ?? []) {
    const p = parse(line);
    if (!p) continue;
    if (normalize(p.blank) === normalize(w.de)) continue;
    out.push({ label: `例句里的说法：${`${p.before}___${p.after}`.replace(/\s+/g, ' ').trim()}`, answer: p.blank, ...altsIf(slotAlts(w, p).map((a) => a.blank)) });
  }
  return out;
}

const KEIN_ACC: Record<'m' | 'f' | 'n' | 'pl', string> = { m: 'keinen', f: 'keine', n: 'kein', pl: 'keine' };

/** Article + noun behind mit / Ich suche / Ich habe. A noun that changes with its article (den Studenten) says so in the
 *  label: the lesson on them only comes at 101, the words come from the first region on. */
function objForm(frame: string, note: string, art: string, w: Word): StormForm {
  const pl = genderOf(w) === 'pl';
  const [form, ...more] = pl ? [art === 'den' ? datPlural(w.de) : w.de] : objForms(w);
  const label = `${frame} ___（${note}${!pl && form !== w.de ? '，名词也变' : ''}）`;
  return { label, answer: `${art} ${form}`, ...altsIf(more.map((x) => `${art} ${x}`)) };
}

/** The same box with the noun's other article as well (mit dem Laptop; mit der / mit dem Cola). */
function eachArticle(w: Word, frame: string, note: string, arts: Record<'m' | 'f' | 'n' | 'pl', string>): StormForm {
  const f = objForm(frame, note, arts[(genderOf(w) ?? 'n') as 'm'], w);
  const more = variantsOf(w).filter((x) => x.art !== w.art).map((x) => objForm(frame, note, arts[gendersOf(x)[0]], x)).flatMap((x) => [x.answer, ...(x.alts ?? [])]);
  return { ...f, ...altsIf([...(f.alts ?? []), ...more.filter((x) => x !== f.answer)]) };
}

/** A verb form. Verbs with sich count with or without it, as everywhere in the game: «sich freuen» shows freut sich,
 *  «(sich) treffen» shows trifft. */
function verbForm(label: string, plain: string, withSich: string, w: Word, alts?: string[]): StormForm {
  if (!w.refl) return { label, answer: plain, ...(alts ? { alts } : {}) };
  return w.refl.startsWith('sich') ? { label, answer: withSich, alts: [plain] } : { label, answer: plain, alts: [withSich] };
}

/** regt auf + sich → regt sich auf. («sich scheiden lassen» conjugates lassen: left as it is.) */
const putSich = (form: string, sich: string, w: Word) => (w.refl?.includes(' lassen') ? form : form.replace(/^\S+/, `$& ${sich}`));

/** The forms the chain asks, in order, for this player's level (2 before Lv21, 3 from Lv21). `tells` leaves out example
 *  sentences that say what is still to be asked (秘境). */
export function stormForms(level: number, w: Word, conjOpen: boolean, tells?: (line: string) => boolean): StormForm[] {
  const want = level >= CONFIG.perfekt.from ? 3 : 2;
  const out: StormForm[] = [];
  if (w.art) {
    const g = (genderOf(w) ?? 'n') as 'm' | 'f' | 'n' | 'pl';
    out.push({ label: '原形，带冠词', answer: fullForm(w), dict: true });
    const hasPl = !!w.pl && w.pl !== '-' && !w.plOnly && w.pl !== w.de;
    const plOpen = level >= UNLOCK.plural;
    const datOpen = level >= CONFIG.phase.datFrom;
    const accOpen = level >= CONFIG.phase.accFrom;
    if (hasPl && plOpen) out.push({ label: '复数，带 die', answer: `die ${w.pl}`, ...altsIf(pluralsOf(w).slice(1).map((x) => `die ${x}`)) });
    else if (datOpen) out.push(eachArticle(w, 'mit', '第三格', DEF.dat));
    if (accOpen && (g === 'm' || out.length < want) && w.id !== 'jude') out.push(eachArticle(w, 'Ich suche', '第四格', DEF.acc)); // „Ich suche den Juden“: never
  } else if (w.pos === 'v' && CONJ[w.de]) {
    const { forms: { er, du }, alt } = CONJ[w.de];
    out.push(verbForm('原形', w.de, reflForm(w).replace(/[()]/g, ''), w));
    if (conjOpen) {
      const it = subjectOf(w.de, 'er'); // es fehlt, es passt
      out.push(verbForm(`${it} ___（现在时）`, er, putSich(er, 'sich', w), w, alt?.er));
      const pf = PERFEKT[w.de];
      const ppLv = !pf ? Infinity : pf.kind === 'reg' ? CONFIG.perfekt.from : pf.kind === 'irr' ? CONFIG.perfekt.irregularFrom : CONFIG.perfekt.prefixFrom;
      const perf = pf ? `${pf.aux === 'sein' ? 'ist' : 'hat'} ${pf.pp}` : '';
      if (perf && level >= ppLv) out.push(verbForm(`完成时：${it} ___（hat / ist + 分词）`, perf, putSich(perf, 'sich', w), w));
      else if (it === 'er') out.push(verbForm('du ___（现在时）', du, putSich(du, w.refl?.endsWith('|Dat') ? 'dir' : 'dich', w), w, alt?.du));
    }
  } else {
    out.push({ label: w.pos === 'adj' ? '原形' : '这个说法', answer: w.de });
  }
  // Drop repeats first (der Kuchen → die Kuchen is fine, but «die Eltern» or «das Wasser» twice is not), then top up
  // (试玩 #57: das Wasser has no plural and its accusative is the dictionary form, so it ended with one box).
  const seen = new Set<string>();
  const res: StormForm[] = [];
  const add = (f: StormForm) => {
    if (res.length < want && !seen.has(normalize(f.answer))) seen.add(normalize(f.answer)), res.push(f);
  };
  out.forEach(add);
  examplePhrases(w).filter((f) => !tells?.(f.label.replace('___', f.answer))).forEach(add);
  // Nouns: the negation with kein (open since Lv5) fits any noun, countable or not; place names have none (keine Schweiz).
  if (w.art && w.pos !== 'name') add(eachArticle(w, 'Ich habe', '否定：没有，用 kein', KEIN_ACC));
  return res;
}

/** How many forms were right before the first wrong one. Input = the boxes joined with |. */
/** Forms right in a row; a miss stops the chain. 天赋「续写」(keepGoing): a miss is skipped and the chain goes on
 *  (the missed form counts for nothing, and `all` is then false). */
export function gradeStorm(w: Word, forms: StormForm[], input: string, keepGoing = false): { n: number; notes: string[]; all: boolean } {
  const parts = input.split('|');
  let n = 0;
  let miss = false;
  const notes: string[] = [];
  for (let i = 0; i < forms.length; i++) {
    const f = forms[i];
    const ok = f.dict
      ? gradeTyped(parts[i] ?? '', w, true).ok
      : [f.answer, ...(f.alts ?? [])].some((a) => gradeTyped(parts[i] ?? '', { ...w, de: a, art: undefined, refl: undefined }, false).ok);
    if (!ok) {
      miss = true;
      if (!keepGoing) {
        notes.push(`第 ${i + 1} 个写错了，连写到这里停：${f.answer}`);
        break;
      }
      notes.push(`第 ${i + 1} 个写错了（续写：跳过，接着写）：${f.answer}`);
      continue;
    }
    n += 1;
  }
  return { n, notes, all: !miss && n === forms.length };
}
