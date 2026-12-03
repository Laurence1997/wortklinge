// 篝火小结 (1.0.26, Lucas 2026-12-03): sitting at the bonfire is a rest ritual. It sums up the stretch since the last
// rest: new words met, words brought to 归名, words retired, accuracy and minutes, the grammar points practised
// (by the questions actually asked) and up to 5 words answered wrong. Nothing done since → no card.
// The snapshot lives in s.rest (save stays v3; an old save without it starts counting from today's log).

import { BOARDS } from './gram/boards';
import { isRetired } from './srs';
import { dayKey, now, type GameState } from './state';

export interface RestSnap {
  /** Time of the last rest (the start of the stretch). */
  at: number;
  /** Sums over every day log at that time, and the retired count. */
  minutes: number;
  correct: number;
  wrong: number;
  newWords: number;
  guiming: number;
  retired: number;
  /** Grammar points practised in the stretch: key → [asked, right]. */
  gram: Record<string, [number, number]>;
  /** Word ids answered wrong in the stretch (newest last, unique). */
  miss: string[];
  /** No rest since the update yet: the baseline is the start of today (an old save). */
  fromToday?: boolean;
}

export interface RestSummary {
  /** true: counted since the last rest; false: no snapshot yet (old save), counted from today's log. */
  sinceRest: boolean;
  /** Start of the stretch (学习主线 1.0.29: tasks finished since). */
  since?: number;
  minutes: number;
  correct: number;
  wrong: number;
  newWords: number;
  guiming: number;
  retired: number;
  /** Up to 4 grammar points, most asked first. */
  gram: Array<{ label: string; n: number; ok: number }>;
  /** Up to 5 word ids answered wrong, newest first. */
  miss: string[];
  /** Today's totals (same count as the leaderboard's daily minutes). */
  today: { minutes: number; newWords: number; guiming: number };
}

export const REST = { gramShown: 4, missShown: 5, missKept: 20 };

/** Labels for the points a stance practises (not in the grammar boards). */
const STANCE_LABEL: Record<string, string> = {
  'stance:nom': '词性 der / die / das',
  'stance:acc': '第四格冠词（den、einen…）',
  'stance:dat': '第三格冠词（dem、einer…）',
  'stance:perfekt': '完成时 haben / sein',
};

export function gramLabel(key: string): string {
  if (STANCE_LABEL[key]) return STANCE_LABEL[key];
  const b = (BOARDS as Record<string, { title: string } | undefined>)[key];
  if (b) return b.title.replace(/^规则怪谈\s*·\s*/, '');
  if (key === 'listen' || key === 'blind') return '听力';
  if (key === 'notice' || key === 'article') return '读文章和告示';
  return key;
}

function totals(s: GameState): Omit<RestSnap, 'at' | 'gram' | 'miss' | 'fromToday'> {
  const t = { minutes: 0, correct: 0, wrong: 0, newWords: 0, guiming: 0, retired: 0 };
  for (const d of Object.values(s.log ?? {})) {
    t.minutes += d.minutes ?? 0;
    t.correct += d.correct ?? 0;
    t.wrong += d.wrong ?? 0;
    t.newWords += d.newWords ?? 0;
    t.guiming += d.guiming ?? 0;
  }
  t.retired = Object.values(s.words).filter((p) => isRetired(p)).length;
  return t;
}

function snap(s: GameState): RestSnap {
  return { at: now(s), ...totals(s), gram: {}, miss: [] };
}

/** Before the first rest after the update: count from the start of today (today's log taken off the totals). */
function todaySnap(s: GameState): RestSnap {
  const t = totals(s);
  const td = s.log?.[dayKey(now(s))];
  return { at: now(s), minutes: t.minutes - (td?.minutes ?? 0), correct: t.correct - (td?.correct ?? 0), wrong: t.wrong - (td?.wrong ?? 0), newWords: t.newWords - (td?.newWords ?? 0), guiming: t.guiming - (td?.guiming ?? 0), retired: t.retired, gram: {}, miss: [], fromToday: true };
}

/** A grammar point (GramSys or 'stance:…') was asked in the stretch. */
export function noteRestGram(s: GameState, key: string, ok: boolean): void {
  const r = (s.rest ??= todaySnap(s));
  const g = (r.gram[key] ??= [0, 0]);
  g[0] += 1;
  if (ok) g[1] += 1;
}

/** A word was answered wrong in the stretch. */
export function noteRestMiss(s: GameState, id: string): void {
  const r = (s.rest ??= todaySnap(s));
  r.miss = [...r.miss.filter((x) => x !== id), id].slice(-REST.missKept);
}

/** The stretch since the last rest (null when nothing was done), and start a new stretch. */
export function takeRestSummary(s: GameState): RestSummary | null {
  const cur = totals(s);
  const r = s.rest;
  const td = s.log?.[dayKey(now(s))];
  const today = { minutes: td?.minutes ?? 0, newWords: td?.newWords ?? 0, guiming: td?.guiming ?? 0 };
  const base: RestSnap = r ?? todaySnap(s);
  const d = (k: 'minutes' | 'correct' | 'wrong' | 'newWords' | 'guiming' | 'retired') => Math.max(0, cur[k] - base[k]);
  const sum: RestSummary = {
    sinceRest: !base.fromToday,
    since: base.at,
    minutes: d('minutes'),
    correct: d('correct'),
    wrong: d('wrong'),
    newWords: d('newWords'),
    guiming: d('guiming'),
    retired: d('retired'),
    gram: Object.entries(base.gram)
      .map(([k, [n, ok]]) => ({ label: gramLabel(k), n, ok }))
      .sort((a, b) => b.n - a.n)
      .slice(0, REST.gramShown),
    miss: [...base.miss].reverse().slice(0, REST.missShown),
    today,
  };
  s.rest = snap(s);
  const empty = !sum.correct && !sum.wrong && !sum.newWords && !sum.guiming && !sum.retired;
  return empty ? null : sum;
}
