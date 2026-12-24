// 小作文 (1.0.115, 游戏设计「小作文分文体、自己改一遍」): which task comes and which words go with it, what can be said about a
// text without the AI (length, greeting, du or Sie), and the second version: which of the marked places the player has put
// right. The tasks are data/essayTasks.ts, the page is ui/essayPage.ts.

import { practiceWords } from './aiPractice';
import { wordCount } from './gram/trialReport';
import { normalize } from './grading';
import { usesWord } from './journal';
import { now, type GameState } from './state';
import type { Word } from './types';
import { ESSAY_BY_ID, ESSAY_TASKS, KIND_ZH, type EssayAsk, type EssayTask } from '../data/essayTasks';
import { WORDS } from '../data/words';

export const ESSAY = {
  words: 3,
  /** Under this share of the asked length a text is not handed in yet. */
  minShare: 0.6,
  /** Finished texts kept in the save. */
  keep: 10,
  /** The day's first text: XP as a share of the level, by the asked length. */
  xp: [[120, 0.08], [80, 0.06], [0, 0.04]] as Array<[words: number, share: number]>,
};

export interface EssaySave {
  /** The one being written. */
  now?: { id: string; words: string[]; text: string };
  /** Tasks written lately, newest last. */
  done?: string[];
  kept?: Array<{ day: string; id: string; text: string }>;
}

export const essayXp = (t: EssayTask): number => ESSAY.xp.find(([n]) => t.words >= n)![1];

const SCENE = new Map(WORDS.map((w) => [w.de, w.scene]));
/** The words to practise that belong to the task's situations. */
function near(t: EssayTask, pool: Word[]): Word[] {
  const scenes = new Set(t.topic.map((x) => SCENE.get(x)).filter(Boolean));
  return pool.filter((w) => w.scene && scenes.has(w.scene));
}

/** The next task of this level: none of those written lately or put back just now (`skip`, newest last), and rather one
 *  whose situations have words to practise. */
export function pickEssay(s: GameState, rng: () => number, skip: string[] = []): EssayTask {
  const fits = ESSAY_TASKS.filter((t) => s.level >= t.from && s.level <= t.to);
  const late = new Set([...skip, ...(s.essay?.done ?? []).slice(-Math.floor(fits.length * 0.7))]);
  const fresh = fits.filter((t) => !late.has(t.id));
  const pool = practiceWords(s, now(s));
  const ranked = (fresh.length ? fresh : fits.filter((t) => t.id !== skip[skip.length - 1]))
    .map((t) => ({ t, n: Math.min(ESSAY.words, near(t, pool).length), r: rng() }))
    .sort((a, b) => b.n - a.n || a.r - b.r);
  return ranked[Math.floor(rng() * Math.min(3, ranked.length))].t;
}

/** Up to three words to practise for a task: those of its situations, then common verbs and adjectives, which go with any. */
export function essayWords(s: GameState, t: EssayTask, rng: () => number): Word[] {
  const pool = practiceWords(s, now(s));
  const fit = near(t, pool).slice(0, ESSAY.words * 3);
  const any = pool.filter((w) => !fit.includes(w) && /^(v|adj|adv)$/.test(w.pos) && (w.rank ?? 9999) <= 1500).slice(0, ESSAY.words * 3);
  const out: Word[] = [];
  for (const from of [fit, any]) while (out.length < ESSAY.words && from.length) out.push(from.splice(Math.floor(rng() * from.length), 1)[0]);
  return out;
}

/** How the reader is addressed; empty where nobody is. */
export const sayTo = (t: EssayAsk): '' | 'du' | 'ihr' | 'Sie' => (t.kind === 'rede' ? 'ihr' : t.formal === undefined ? '' : t.formal ? 'Sie' : 'du');

const reader = (t: EssayAsk): string => (t.who ? `写给${/^[A-Z]/.test(t.who) ? ' ' : ''}${t.who}` : '');
/** Whom, how and how long, for the page and the AI: 写给 Lena（室友），用 du，约 25 词. */
export const essayFrame = (t: EssayAsk): string => [reader(t), sayTo(t) && `用 ${sayTo(t)}`, `约 ${t.words} 词`].filter(Boolean).join('，');

/** The task in one line, for the AI (its function from before 1.0.115 cuts it at 200 letters). */
export const essayLine = (t: EssayAsk): string => `${KIND_ZH[t.kind]}，${essayFrame(t)}。${t.zh}要点：${t.points.join('；')}。`;

/** Too short to be handed in, or null. */
export function tooShort(t: EssayAsk, text: string): string | null {
  const n = wordCount(text);
  return n < t.words * ESSAY.minShare ? `还短：现在 ${n} 个词，这题要写 ${t.words} 个词左右。每个要点都写到再交。` : null;
}

const HELLO = /^\s*(liebe[rs]?|hallo|hi|hey|moin|servus|guten (tag|morgen|abend)|sehr geehrte[rs]?|werte[rs]?)(?![a-zäöüß])/i;
const BYE = /(gr(ü|ue)(ß|ss)e?n?|bis (bald|dann|später|spaeter|morgen|gleich|nachher|zum|n(ä|ae)chste|heute|[a-zäöü]+(tag|woch|abend))|tsch(ü|ue)ss?|ciao|mach'?s gut|dein[e]?|euer|eure|\b(lg|vg|mfg)\b)/i;
/** du-forms in a text for somebody you call Sie. */
const DU = /(?<![A-Za-zÄÖÜäöüß])(du|dich|dir|dein(e|en|em|er|es)?|euch|euer|eure[nmrs]?)(?![A-Za-zÄÖÜäöüß])/i;
/** A capital Sie, Ihnen, Ihr… that does not open its sentence. */
const SIE = /(?<=[a-zäöüß0-9,] )(Sie|Ihnen|Ihre?[nmrs]?)(?![A-Za-zÄÖÜäöüß])/;

/** What a rule can say about the form of a letter: greeting, last line, du or Sie. */
export function formNotes(t: EssayAsk, text: string): string[] {
  const out: string[] = [];
  if (t.who && t.kind !== 'rede') {
    if (!HELLO.test(text)) out.push('开头没有称呼。');
    // Forgotten between friends in a chat, never in a letter.
    if (!BYE.test(text.trim().split(/\s+/).slice(-8).join(' '))) out.push('结尾没有问候。');
  }
  if (t.formal === true) {
    const m = DU.exec(text);
    if (m) out.push(`${reader(t)}要用 Sie，你写了「${m[0]}」。`);
  } else if (t.formal === false) {
    const m = SIE.exec(text);
    if (m) out.push(`${reader(t)}用 ${sayTo(t)}，句子中间大写的「${m[0]}」是在称呼「您」。`);
  }
  return out;
}

export interface Mark {
  bad: string;
  fix: string;
  why: string;
  /** Where it stands in the text (letters); absent when it can't be found there. */
  at?: [from: number, to: number];
}
/** changed: something else stands there now, which only the AI could judge. */
export type Repair = 'ok' | 'changed' | 'same';

interface Tok {
  t: string;
  from: number;
  to: number;
}
/** The words of a text as they are compared (case, ae for ä and punctuation never count), with their places. */
function toks(text: string): Tok[] {
  return [...text.matchAll(/[\p{L}\d]+/gu)].map((m) => ({ t: normalize(m[0]), from: m.index!, to: m.index! + m[0].length }));
}
/** The same words in the same order. */
export const sameText = (a: string, b: string): boolean => toks(a).map((x) => x.t).join(' ') === toks(b).map((x) => x.t).join(' ');
/** Where the words of `part` stand in a row. */
function runs(text: Tok[], part: Tok[]): number[] {
  if (!part.length) return [];
  return text.flatMap((_, i) => (part.every((p, j) => text[i + j]?.t === p.t) ? [i] : []));
}

/** The AI's corrections with their places in the text, in the order they stand there; those it can't be found for last. */
export function marksOf(text: string, errors: ReadonlyArray<{ bad?: string; fix?: string; why?: string }> | undefined): Mark[] {
  const all = toks(text);
  const used = new Set<number>();
  const marks = (Array.isArray(errors) ? errors : [])
    .map((e) => ({ bad: String(e?.bad ?? '').trim(), fix: String(e?.fix ?? '').trim(), why: String(e?.why ?? '').trim() }))
    // Not an error in this game: only case, ae for ä or a comma differ.
    .filter((e) => (e.bad || e.why) && !(e.bad && e.fix && sameText(e.bad, e.fix)))
    .map((e): Mark => {
      const part = toks(e.bad);
      const i = runs(all, part).find((x) => !used.has(x));
      if (i === undefined) return e;
      used.add(i);
      return { ...e, at: [all[i].from, all[i + part.length - 1].to] };
    });
  return marks.sort((a, b) => (a.at?.[0] ?? 1e9) - (b.at?.[0] ?? 1e9));
}

/** What became of the marked places in the second version. A mistake marked twice has to be put right twice. */
export function repairsOf(first: string, second: string, marks: Mark[]): Repair[] {
  const a = toks(first), b = toks(second);
  const n = (t: Tok[], part: string) => runs(t, toks(part)).length;
  // How many right forms are new and how many wrong ones are gone, less those already counted for a mark.
  const left = new Map<string, number>();
  const take = (key: string, all: number): boolean => {
    const x = left.get(key) ?? all;
    left.set(key, x - 1);
    return x > 0;
  };
  return marks.map((m) => {
    const bad = `- ${normalize(m.bad)}`, fix = `+ ${normalize(m.fix)}`;
    const had = n(a, m.bad);
    if (take(fix, n(b, m.fix) - n(a, m.fix))) {
      take(bad, had - n(b, m.bad));
      return 'ok';
    }
    // Not found in the first version either: all that can be said is whether anything was changed.
    if (!had) return first.trim() === second.trim() ? 'same' : 'changed';
    if (!take(bad, had - n(b, m.bad))) return 'same';
    // den Hund → Hund: nothing new, only the wrong word is gone.
    return n(toks(m.bad), m.fix) && n(b, m.fix) >= n(a, m.fix) ? 'ok' : 'changed';
  });
}

/** Enough of the marked places dealt with: half of them. */
export const reworked = (r: Repair[]): boolean => r.filter((x) => x !== 'same').length * 2 >= r.length;

/** The given words that the finished text uses, outside of the places that are still wrong. */
export function wordsUsed(text: string, words: Word[], marks: Mark[], r: Repair[]): Word[] {
  const open = marks.filter((_, i) => r[i] !== 'ok').map((m) => m.bad);
  return words.filter((w) => usesWord(text, w) && !open.some((x) => usesWord(x, w)));
}

/** The text is finished: into the kept ones, its task to the back of the row, the draft away. `again`: worked on once
 *  more, it takes the place of what was kept of it. */
export function keepEssay(s: GameState, t: EssayTask, text: string, day: string, again = false): void {
  const e = (s.essay ??= {});
  const kept = e.kept ?? [];
  e.kept = [...(again ? kept.slice(0, -1) : kept), { day, id: t.id, text: text.trim() }].slice(-ESSAY.keep);
  e.done = [...(e.done ?? []).filter((x) => x !== t.id), t.id].slice(-ESSAY_TASKS.length);
  delete e.now;
}

/** The unfinished one, if its task still exists. */
export function draftOf(s: GameState): { task: EssayTask; words: Word[]; text: string } | null {
  const d = s.essay?.now;
  const task = d && ESSAY_BY_ID[d.id];
  if (!task || (!d.text.trim() && !(s.level >= task.from && s.level <= task.to))) return null;
  return { task, words: d.words.map((id) => WORDS.find((w) => w.id === id)).filter((w): w is Word => !!w), text: d.text };
}
