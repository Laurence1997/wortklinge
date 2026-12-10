// 手机单词快刷 (Lucas 2026-11-30, 游戏设计 三「手机复习页」): 10 words a group, first pass fill in the vowels
// (Z_mm_r), second pass a dictation (the word is read aloud, Chinese shown, write it whole, nouns with the article),
// then each word comes back in one example sentence. Practice only (1.0.67, Lucas 2026-12-09 按推荐 3): words the phone
// can review in a sentence stay out of it, because a dictation minutes after the vowel pass showed the word tests
// short-term memory, not the spaced recall the review schedule stands for.

import { makeCloze } from './cloze';
import { gradeTyped } from './grading';
import { isPlaced } from './placement';
import { shuffle, type Rng } from './rng';
import { sepTwoBlank } from './reviewCloze';
import { isPattern } from './satzmuster';
import { now, type GameState } from './state';
import type { Word } from './types';
import { fullForm, hasArticleQuestion, WORD_BY_ID, WORDS } from '../data/words';
import { SCENES } from '../data/world';
import { erodeOpen } from './erosion';
import { eligible } from './spawn';
import { previewedIds } from './preview';
import { phoneKind } from './mobileReview';

export const DRILL = { size: 10 };

const VOWEL = /[aeiouäöüy]/i;

function drillable(w: Word | undefined): w is Word {
  return !!w && !isPattern(w) && !/\s/.test(w.de) && w.de.length >= 2 && VOWEL.test(w.de);
}

/** `first` (听着复习's 「没记住」 words), then words with past mistakes, then the newest learned words; never a word the
 *  phone can review in a sentence now (phoneKind). */
export function pickDrill(s: GameState, rng: Rng, n = DRILL.size, t = now(s), first: string[] = []): string[] {
  const out: string[] = [];
  const taken = new Set<string>();
  const add = (id: string) => {
    if (out.length < n && !taken.has(id) && drillable(WORD_BY_ID[id]) && s.words[id] && !phoneKind(s, id, t)) {
      out.push(id);
      taken.add(id);
    }
  };
  for (const id of first) if (!isPlaced(s.words[id])) add(id);
  const learned = Object.entries(s.words).filter(([id, p]) => p && !isPlaced(p) && (p.stage ?? 0) >= 1 && WORD_BY_ID[id]);
  const slipped = learned.filter(([, p]) => (p.wrong ?? 0) > 0 || p.lapsed).sort((a, b) => (b[1].lastSeen ?? 0) - (a[1].lastSeen ?? 0));
  // a little shuffle inside the slipped words so the same ten don't come every time
  for (let i = slipped.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * Math.min(i + 1, 30));
    [slipped[i], slipped[j]] = [slipped[j], slipped[i]];
  }
  for (const [id] of slipped) add(id);
  for (const [id] of learned.sort((a, b) => (b[1].lastSeen ?? 0) - (a[1].lastSeen ?? 0))) add(id);
  return out;
}

/** 新词预习 (Lucas 2026-11-30): the next words the game will bring, never met and not previewed yet. Field scenes of
 *  the region you are in, in route order, then the regions before it; only words that can come as monsters now. */
export function pickPreview(s: GameState, n = DRILL.size, skip: Iterable<string> = []): string[] {
  const seen = new Set<string>([...previewedIds(s), ...skip]);
  const out: string[] = [];
  const here = s.region ?? 1;
  const scenes = SCENES.filter((sc) => sc.type === 'field' && sc.region <= here).sort((a, b) => (a.region === here ? 0 : 1) - (b.region === here ? 0 : 1) || b.region - a.region || a.no - b.no);
  for (const sc of scenes) {
    const ids = [...(sc.words ?? []), ...(sc.erodeSeg && sc.eroded?.length && erodeOpen(s, sc.erodeSeg) ? sc.eroded : [])];
    for (const id of ids) {
      if (out.length >= n) return out;
      const w = WORD_BY_ID[id];
      if (seen.has(id) || s.words[id] || !drillable(w) || w.tutorial || w.pos === 'phr' || !eligible(s, w)) continue;
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** Z_mm_r: every vowel letter of the word itself becomes _, the article stays. */
export function vowelMask(w: Word): string {
  const masked = w.de.replace(/[aeiouäöüy]/gi, '_');
  return w.art ? `${w.art} ${masked}` : masked;
}

/** First pass: the whole word, article not needed (it is shown). */
export function gradeVowels(input: string, w: Word): { ok: boolean; answer: string } {
  const v = gradeTyped(input.replace(/^(der|die|das)\s+/i, ''), w, false);
  return { ok: v.ok, answer: fullForm(w) };
}

/** Second pass: dictation, nouns with the article (same rules as the game's typing: ae = ä, case free). */
export function gradeDictation(input: string, w: Word): { ok: boolean; answer: string; notes: string[] } {
  const v = gradeTyped(input, w, hasArticleQuestion(w));
  return { ok: v.ok, answer: fullForm(w), notes: v.notes };
}

/** One example sentence for the round-up (null when the word has none). */
export function exampleOf(id: string, rng: Rng): { de: string; zh: string } | null {
  const w = WORD_BY_ID[id];
  const c = w ? makeCloze(w, 'base', rng) ?? makeCloze(w, 'form', rng) : null;
  return c ? { de: c.full, zh: c.zh } : null;
}

// ---- 新词预习先猜后看 (游戏设计 三「手机复习页」教学评估第二版 ⑤, 手机复习页教学评估 8) --------------------------

/** The senses of a Chinese gloss: 「毯子，被子；天花板」 → 毯子 / 被子 / 天花板. */
function senses(zh: string): string[] {
  return zh.split(/[；;，,、（）()／/]/).map((x) => x.trim()).filter(Boolean);
}

/** Two meanings of other words of the same kind (near its level when there are enough) that share no sense with it. */
function decoys(w: Word, rng: Rng): string[] {
  const mine = senses(w.zh);
  const clash = (zh: string) => senses(zh).some((x) => mine.some((m) => m.includes(x) || x.includes(m)));
  const ok = (x: Word) => x.id !== w.id && x.pos === w.pos && !x.digit && !!x.zh && x.zh !== w.zh && !clash(x.zh);
  const near = WORDS.filter((x) => ok(x) && Math.abs(x.lvl - w.lvl) <= 20);
  const pool = near.length >= 6 ? near : WORDS.filter(ok);
  const out: string[] = [];
  for (const x of shuffle(rng, [...pool])) {
    if (out.length >= 2) break;
    if (!out.includes(x.zh) && !out.some((o) => clash(o) || senses(o).some((y) => senses(x.zh).includes(y)))) out.push(x.zh);
  }
  return out;
}

export interface PreviewGuess {
  /** The sentence in pieces; `mark` = the word (both parts of a separable verb). */
  segs: Array<{ t: string; mark?: boolean }>;
  de: string;
  zh: string;
  /** Its meaning and two others, shuffled. */
  options: string[];
}

/** 先猜后看: one example sentence with the word in bold and no Chinese, and its meaning among two others. Null for a
 *  word without a sentence (or without two fitting other meanings): it is shown at once. */
export function previewGuess(id: string, rng: Rng): PreviewGuess | null {
  const w = WORD_BY_ID[id];
  const c0 = w ? makeCloze(w, 'base', rng) ?? makeCloze(w, 'form', rng) : null;
  if (!w || !c0 || !c0.zh) return null;
  const c = sepTwoBlank(w, c0);
  const parts = c.shown.split('___');
  const words = c.answer.split(' … ');
  if (parts.length !== words.length + 1) return null;
  const segs: PreviewGuess['segs'] = [];
  parts.forEach((t, i) => {
    if (t) segs.push({ t });
    if (i < words.length) segs.push({ t: words[i], mark: true });
  });
  const others = decoys(w, rng);
  if (others.length < 2) return null;
  return { segs, de: c.full, zh: c.zh, options: shuffle(rng, [w.zh, ...others]) };
}
