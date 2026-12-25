// AI 批改造句 + 决斗场 (10 级) + 小作文 (20 级) (游戏设计 rev 459): client side of the `ai-tutor` edge function (supabase/functions/ai-tutor).
// Logged-in players only; the function holds the model keys and the daily cap. Offline or over the cap → null,
// and the game keeps its own rule-based grading.

import { outOfReach, sb } from './cloud';
import { CONJ, PERSONS } from '../data/verbs';
import type { Word } from '../core/types';
import type { GameState } from '../core/state';
import { WORD_BY_ID } from '../data/words';
import { pluralsOf } from '../core/bothRight';
import { normalize } from '../core/grading';
import { findUse } from '../core/journal';

/** Open levels (rev 459). Daily caps live in the database (public.ai_settings, NULL = unlimited) and per account
 *  (public.ai_user_caps); this side only knows the levels. */
export const AI_TUTOR = { from: 10, grade: 10, duel: 10, essay: 20, elite: 10 };

export interface AiGrade {
  ok: boolean;
  step: 'rule' | 'ai';
  errors: Array<{ bad: string; fix: string; why: string }>;
  better: string;
}

export interface DuelLine {
  de: string;
  zh: string;
  note: string;
  done: boolean;
  /** Target word ids this reply used right. */
  used?: string[];
  /** 防泄露: targets the model kept saying first (regenerated once); they leave this talk. */
  dropped?: string[];
  /** 1.0.95: targets the reply used but the model judged used wrong (meaning or grammar); new ai-tutor only. */
  wrong?: string[];
  /** 冒险者: grammar points of this talk the player's last line used right (shown, no reward). */
  gramOk?: string[];
}

/** 冒险者 in the world chat: one line (null when the AI is out). */
export async function worldLine(p: { name: string; origin: string; manner: string; topic: string; level: number; mention?: { nick: string; text: string }; recent: string[] }): Promise<string | null> {
  const r = await call<{ de: string }>({ mode: 'world', ...p });
  return 'error' in r || !r.de ? null : r.de;
}

/** The forms of a word a sentence may use (Tee, Tees; trinken, trinke, trinkst …). */
export function wordForms(w: Word): string[] {
  const out = new Set<string>([w.de]);
  for (const pl of pluralsOf(w)) out.add(pl);
  const c = CONJ[w.de];
  if (c) for (const p of PERSONS) out.add(c.forms[p]);
  return [...out];
}

/** The forms sent to the AI function for one word in this text (1.0.95). When the game's own check finds the word
 *  (journal.findUse: ging, genommen, rufe … an, Männern, größer), the tokens it found go first, so the function's simpler
 *  rule check can't call a used word missing; the dictionary forms follow for the NPC leak check. Works with the
 *  deployed function as it is (it takes up to 20 forms a word). */
export function sendForms(text: string, w: Word): string[] {
  const hit = findUse(text, w);
  const base = wordForms(w);
  return hit ? [hit.join(' '), ...base.filter((f) => f !== hit.join(' '))] : base;
}

const NOUN_END = /^(s|es|n|en|e|er|ern|ns)$/;
/** 全游戏统一：ae/oe/ue/ss 和大小写不算错。玩家句子里要用的词（gepaeck、gepäck、GEPAECKS）先改回标准写法
 *  （Gepäck、Gepäcks）再交给 AI，免得模型或 LanguageTool 因为写法判这个词「用错了」而不算用上（1.0.17，Lucas
 *  11-28 报 gepaeck 没算）。只动目标词，其他词照原样。 */
export function canonTargets(text: string, words: Word[]): string {
  const forms: Array<{ f: string; n: string; noun: boolean }> = [];
  for (const w of words) {
    const noun = !!w.art || /^[A-ZÄÖÜ]/.test(w.de);
    for (const form of wordForms(w)) for (const f of form.split(/\s+/)) if (f.length >= 3) forms.push({ f, n: normalize(f), noun: noun && /^[A-ZÄÖÜ]/.test(f) });
  }
  if (!forms.length || !text) return text;
  return text.replace(/[A-Za-zÄÖÜäöüß]+/g, (tok) => {
    const t = normalize(tok);
    for (const { f, n, noun } of forms) {
      let out = '';
      if (t === n) out = f;
      else if (n.length >= 4 && t.startsWith(n) && t.length <= n.length + 3) {
        const end = t.slice(n.length);
        if (!noun || !NOUN_END.test(end)) continue; // endet is not a form of das Ende
        out = f + end;
      } else continue;
      if (!noun && /^[A-ZÄÖÜ]/.test(tok)) out = out[0].toUpperCase() + out.slice(1); // sentence start
      return out;
    }
    return tok;
  });
}

/** The player's learned words (seen at least once), newest first, for the model to stay inside. */
export function knownWords(s: GameState, max = 500): string[] {
  return Object.entries(s.words)
    .sort((a, b) => (b[1].lastSeen ?? 0) - (a[1].lastSeen ?? 0))
    .map(([id]) => WORD_BY_ID[id]?.de)
    .filter((x): x is string => !!x)
    .slice(0, max);
}

/** 电脑版离线 (1.0.100): what every AI feature says without network. */
export const OFFLINE_AI = '现在没联网，AI 功能联网后才能用；其他玩法照常。';

async function call<T>(body: Record<string, unknown>): Promise<T | { error: string }> {
  if (await outOfReach()) return { error: 'offline' };
  try {
    // Given up after a minute (1.0.113): when the network dies in the middle, nothing would ever come back.
    const { data, error } = await sb.functions.invoke('ai-tutor', { body, timeout: 60_000 });
    if (error) {
      const status = (error as { context?: { status?: number } }).context?.status;
      // 502 = the model is unavailable (out of credit or down): the game says so and goes on without AI.
      return { error: status === 429 ? 'quota' : status === 401 ? 'login' : status === 502 ? 'model' : 'net' };
    }
    return data as T;
  } catch {
    return { error: 'net' };
  }
}

/** `w`: the word it has to use. A list: words it may use, spelled right for the AI if it does; none is asked for (重铸石). */
export function aiGrade(sentence: string, w: Word | Word[], task: string, level: number, known: string[] = []) {
  const text = canonTargets(sentence, [w].flat());
  return call<AiGrade>({ mode: 'grade', sentence: text, forms: Array.isArray(w) ? [] : sendForms(text, w), task, level, known });
}

/** `round` / `rounds`: which player line this is and how many the talk allows, so the NPC can wrap up in time. */
export function duelTurn(scene: string, history: Array<{ who: 'npc' | 'me'; de: string }>, reply: string, level: number, targets: Word[] = [], known: string[] = [], grammar: string[] = [], round = 0, rounds = 0) {
  const text = canonTargets(reply, targets);
  return call<DuelLine>({ mode: 'duel', scene, history, reply: text, level, known, grammar, round, rounds, targets: targets.map((w) => ({ id: w.id, de: w.de, forms: text ? sendForms(text, w) : wordForms(w) })) });
}

export interface EssayGrade extends AiGrade {
  missing?: string[];
  /** For a text with points (1.0.115): is each of them covered, and one line each on the tone and on how it hangs
   *  together, empty when there is nothing to say. An ai-tutor from before that leaves all three out. */
  points?: boolean[];
  tone?: string;
  flow?: string;
}

/** A whole text (小作文 20 级, 篝火日记, 突破试炼「写一段」). `missing` = given words the text did not use; `points` = what it
 *  has to say. */
export function aiEssay(text: string, words: Word[], task: string, level: number, known: string[] = [], points?: string[]) {
  const t = canonTargets(text, words);
  return call<EssayGrade>({ mode: 'essay', text: t, words: words.map((w) => sendForms(t, w)), task, level, known, points });
}

/** Several words at once (篝火日记): the text must use at least one of them. */
export function aiGradeText(text: string, words: Word[], task: string, level: number, known: string[] = []) {
  const t = canonTargets(text, words);
  // The found words' tokens first: the function keeps the first 20 forms of the whole list.
  const found = words.map((w) => findUse(t, w)).filter((x): x is string[] => !!x).map((x) => x.join(' '));
  return call<AiGrade>({ mode: 'grade', sentence: t, forms: [...found, ...words.flatMap(wordForms)], task, level, known });
}

export interface AiOpinion {
  ok: boolean;
  note: string;
  errors: Array<{ bad: string; fix: string; why: string }>;
  better: string;
}

/** 开口表达观点 (121): does the reply take a position on the claim with a reason that holds? */
export function aiOpinion(claim: string, reply: string, level: number, known: string[] = []) {
  return call<AiOpinion>({ mode: 'opinion', claim, reply, level, known });
}

export interface PersuadeLine {
  de: string;
  zh: string;
  note: string;
  convinced: boolean;
  registerWrong: boolean;
}

/** 说服段: one round with the NPC (the duel engine). */
export function persuadeTurn(p: { scene: string; cares: string; formal: boolean; argue: boolean }, attempt: number, history: Array<{ who: 'npc' | 'me'; de: string }>, reply: string, level: number, known: string[] = []) {
  return call<PersuadeLine>({ mode: 'persuade', ...p, attempt, history, reply, level, known });
}
