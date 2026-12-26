// 武器的词条在地图上做什么 (1.0.125; 游戏设计 九「防具减伤，武器出词条」): who answers when you call a name (隔空点名), which word of
// the same root comes after one you wrote (词族), which sentence a monster leaves behind (字条). Only the choosing is here:
// where they stand and what you see is the map's and the controller's, what they pay is in gearfx.ts.

import { articlesOf } from './bothRight';
import { ARTICLE_RE, EXAMPLES, parse, showsWord } from './cloze';
import { synonymsOf, SYN_NOTE } from './dedef';
import { fxOn } from './gearfx';
import { NOTE_CHANCE } from './gearlines';
import { ARTICLES, gradeTyped, levenshtein, normalize } from './grading';
import { findUse } from './journal';
import { isPlaced } from './placement';
import { pick, type Rng } from './rng';
import { isPattern } from './satzmuster';
import { eligible } from './spawn';
import { isRetired, kindOf, needsVerify, pendingToday } from './srs';
import { now, type GameState } from './state';
import type { Word } from './types';
import { LEX_REL } from '../data/lexicon';
import { hasArticleQuestion, WORD_BY_ID } from '../data/words';

/** What these rules look at of a monster on the map (game/WorldScene.ts MonsterEntity). */
export interface OnMap {
  word: Word;
  isEcho?: boolean;
  scripted?: string;
  elite?: unknown;
  phrase?: string;
  challenge?: boolean;
  red?: boolean;
  opinion?: boolean;
}

/** A word you have met, and that does nothing of its own before a fight. (蚀变 words count too: their names are eaten on the
 *  map, but they hear them when you call, and a 字条 in your hand lights them up.) */
export const known = (s: GameState, m: OnMap): boolean =>
  !m.isEcho && !m.scripted && !m.elite && !m.phrase && !m.challenge && !m.red && !m.opinion && m.word.family !== 'truhe' && !isPattern(m.word) && !!s.words[m.word.id];

// ---- 隔空点名 --------------------------------------------------------------------------------------------------------

export interface Called<M> {
  /** It comes. */
  m?: M;
  /** Nobody comes: why, as far as it can be said without giving a name away. */
  say?: string;
  /** Only the way it was written: this was no try yet. */
  again?: boolean;
}

/** Whose name is this? `near` = who can hear you, nearest first. */
export function calledBy<M extends OnMap>(input: string, near: readonly M[]): Called<M> {
  const m = near.find((x) => gradeTyped(input, x.word, hasArticleQuestion(x.word)).ok);
  if (m) return { m };
  const typed = normalize(input), first = typed.split(' ')[0], rest = typed.slice(first.length + 1);
  const nouns = near.map((x) => x.word).filter(hasArticleQuestion), name = (w: Word) => normalize(w.de);
  if (nouns.some((w) => name(w) === typed)) return { say: '名词要带上冠词 der / die / das', again: true };
  if (near.some((x) => synonymsOf(x.word).some((y) => gradeTyped(input, y, hasArticleQuestion(y)).ok))) return { say: SYN_NOTE, again: true };
  if (ARTICLES.includes(first) && nouns.some((w) => name(w) === rest)) return { say: '没人应：名字对，冠词不对' };
  const close = (w: Word) => (hasArticleQuestion(w) ? articlesOf(w).some((a) => levenshtein(typed, `${a} ${name(w)}`) === 1) : levenshtein(typed, name(w)) === 1);
  return { say: near.some((x) => close(x.word)) ? '没人应：差一个字母' : '没人应' };
}

// ---- 词族 ------------------------------------------------------------------------------------------------------------

/** Not further above you than a 挑战怪. */
const KIN_ABOVE = 2;

/** The word of the same root that comes next, or null: one that is due, else a new one, else one you are still learning.
 *  `taken` = the words on the map. */
export function kinOf(s: GameState, w: Word, taken: ReadonlySet<string>, rng: Rng): { word: Word; kind: 'new' | 'due' | 'shadow' } | null {
  const t = now(s);
  const free = (LEX_REL[w.id]?.[0] ?? []).map((id) => WORD_BY_ID[id]).filter((x): x is Word => !!x && x.id !== w.id && !x.tutorial && !isPattern(x) && x.lvl <= s.level + KIN_ABOVE && !taken.has(x.id) && eligible(s, x) && !pendingToday(s.words[x.id], t));
  const kind = (x: Word) => (needsVerify(s, x, t) || kindOf(s, x, t) === 'due' ? 'due' : isRetired(s.words[x.id]) || kindOf(s, x, t) === 'guiming' ? null : isPlaced(s.words[x.id]) || !s.words[x.id] ? 'new' : 'shadow');
  for (const k of ['due', 'new', 'shadow'] as const) {
    const of = free.filter((x) => kind(x) === k);
    if (of.length) return { word: pick(rng, of), kind: k === 'due' && kindOf(s, of[0], t) !== 'due' ? 'shadow' : k };
  }
  return null;
}

// ---- 字条 ------------------------------------------------------------------------------------------------------------

export interface Note<M> {
  m: M;
  /** The sentence with its gap, and whole; its Chinese. */
  shown: string;
  full: string;
  zh: string;
}

/** A sentence says too little around the gap with fewer words than this. */
const NOTE_WORDS = 4;

/** Does the monster you just beat leave a 字条, and which? `here` = the monsters of the scene you stand in: two of them have
 *  names to read, so there is something to choose from. Null: none this time. */
export function noteOf<M extends OnMap>(s: GameState, here: readonly M[], rng: Rng): Note<M> | null {
  const lv = fxOn(s, 'note');
  if (!lv || rng() >= NOTE_CHANCE[lv - 1]) return null;
  const named = here.filter((m) => known(s, m));
  if (named.length < 2) return null;
  const gives = (w: Word, text: string) => showsWord(w, text) || !!findUse(text, w);
  // A word that waits for its 斩杀 check is not hinted at, and no other name of the scene is given away, in no form of it.
  const all = named.flatMap((m) =>
    needsVerify(s, m.word)
      ? []
      : (EXAMPLES[m.word.id] ?? []).flatMap((line) => {
          const p = parse(line);
          if (!p?.zh || showsWord(m.word, `${p.before} ${p.after}`) || (hasArticleQuestion(m.word) && !ARTICLE_RE.test(`${p.blank} `))) return [];
          const text = (gap: string) => `${p.before}${gap}${p.after}`.replace(/\s+/g, ' ').trim(), shown = text('___');
          return here.some((o) => o !== m && gives(o.word, shown)) ? [] : [{ m, shown, full: text(p.blank), zh: p.zh }];
        }),
  );
  const rich = all.filter((x) => x.shown.split(' ').length > NOTE_WORDS);
  return all.length ? pick(rng, rich.length ? rich : all) : null;
}
