// 学习记录页 (1.0.42, Lucas 2026-12-04「按推荐」): totals and day series for the panel that replaced 「数据与存档」.
// Reads only s.log (the per-day counters) and s.words; writes nothing, so the save is untouched. (单词记得牢不牢: keep.ts.)

import { confirmed } from './board';
import { dayKey, now, type DayLog, type GameState } from './state';

export interface StudyTotals {
  minutes: number;
  /** Words shown known: 归名 or retired (same count as the 水平榜). */
  known: number;
  newWords: number;
  guiming: number;
  /** Days in a row with play minutes or answers, ending today (or yesterday while today has none yet). */
  streak: number;
  /** Right answers / all answers, 0–100; null before any answer. */
  accuracy: number | null;
  /** Days with any play minutes. */
  daysPlayed: number;
}

export interface StudyDay {
  day: string;
  minutes: number;
  newWords: number;
  guiming: number;
  correct: number;
  wrong: number;
  kills: number;
}

const DAY_MS = 86_400_000;

/** The day key `back` days before t's day (noon, so DST shifts never skip or repeat a day). */
function dayBefore(t: number, back: number): string {
  const k = dayKey(t);
  const [y, m, d] = k.split('-').map(Number);
  const base = new Date(y, m - 1, d, 12).getTime();
  const x = new Date(base - back * DAY_MS);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** A day counts as studied with play minutes or any answer (1.0.48: answers on the phone count, the phone has no minutes in the save). */
function played(l: DayLog | undefined): boolean {
  return !!l && ((l.minutes ?? 0) > 0 || (l.correct ?? 0) + (l.wrong ?? 0) > 0);
}

export function studyTotals(s: GameState, t = now(s)): StudyTotals {
  const tot = { minutes: 0, newWords: 0, guiming: 0, correct: 0, wrong: 0, daysPlayed: 0 };
  for (const l of Object.values(s.log ?? {})) {
    tot.minutes += l.minutes ?? 0;
    tot.newWords += l.newWords ?? 0;
    tot.guiming += l.guiming ?? 0;
    tot.correct += l.correct ?? 0;
    tot.wrong += l.wrong ?? 0;
    if (played(l)) tot.daysPlayed++;
  }
  let streak = 0;
  // Today without minutes yet doesn't break the streak: start counting from yesterday.
  let back = played(s.log?.[dayBefore(t, 0)]) ? 0 : 1;
  while (played(s.log?.[dayBefore(t, back)])) {
    streak++;
    back++;
  }
  const known = Object.values(s.words).filter((p) => confirmed(p)).length;
  const answers = tot.correct + tot.wrong;
  return {
    minutes: tot.minutes,
    known,
    newWords: tot.newWords,
    guiming: tot.guiming,
    streak,
    accuracy: answers ? Math.round((100 * tot.correct) / answers) : null,
    daysPlayed: tot.daysPlayed,
  };
}

/** The last `days` days, oldest first, today last; days without play are zeros. */
export function studySeries(s: GameState, days: number, t = now(s)): StudyDay[] {
  const out: StudyDay[] = [];
  for (let back = days - 1; back >= 0; back--) {
    const day = dayBefore(t, back);
    const l = s.log?.[day];
    out.push({ day, minutes: l?.minutes ?? 0, newWords: l?.newWords ?? 0, guiming: l?.guiming ?? 0, correct: l?.correct ?? 0, wrong: l?.wrong ?? 0, kills: l?.kills ?? 0 });
  }
  return out;
}

/** 「3 小时 20 分」 / 「45 分钟」. */
export function minutesZh(m: number): string {
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} 小时 ${r} 分` : `${h} 小时`;
}
