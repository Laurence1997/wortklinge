import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/state';
import { makeRng } from '../src/core/rng';
import { CONFIG, DAY } from '../src/core/config';
import { applyReviewEvent, foldReviews, phoneKind, phoneOpenWords, pickPhoneRound, type ReviewEvent } from '../src/core/mobileReview';
import { WORDS } from '../src/data/words';
import { reminderIcs, nextAt } from '../src/mobile/reminder';

const T0 = Date.UTC(2026, 11, 9, 12, 0, 0);
const base = { firstSeen: 0, lastSeen: 0, relapse: 0, correct: 1, wrong: 0, read: 1, write: 1 };

function game() {
  const s = newGame('T', 'x', T0);
  s.createdAt = T0 - 60 * DAY; // older than the answers below (1.0.107: earlier ones are another character's)
  s.level = 30;
  s.timeOffset = T0 - Date.now();
  return s;
}

describe('手机接住电脑才能做的复习 (1.0.67)', () => {
  const ws = WORDS.filter((w) => w.art && !/\s/.test(w.de)).slice(0, 8);

  it('knows what each word waits for', () => {
    const s = game();
    s.words[ws[0].id] = { ...base, stage: 3, due: T0 - DAY, ivl: 2 * DAY, fix: 0, ctx: 0 } as never; // 语境复习
    s.words[ws[1].id] = { ...base, stage: 2, lapsed: true, due: T0 - DAY, lastSeen: T0 - DAY } as never; // 复发, seen yesterday
    s.words[ws[2].id] = { ...base, stage: 2, lapsed: true, due: T0, lastSeen: T0 - 60_000 } as never; // 复发 today: not yet
    s.words[ws[3].id] = { ...base, stage: 3, due: T0 - 10 * DAY, ivl: 2 * DAY, fix: 0, ctx: 0 } as never; // 2 gaps overdue → 复习怪
    s.words[ws[4].id] = { ...base, stage: 2, due: T0 + DAY, pend: T0 - DAY } as never; // 待确认 from yesterday
    s.words[ws[5].id] = { ...base, stage: 2, due: T0 + DAY, pend: T0 - 60_000 } as never; // 待确认 today: not yet
    s.words[ws[6].id] = { ...base, stage: 3, due: T0 + DAY, retired: T0 - 31 * DAY } as never; // 回响
    s.words[ws[7].id] = { ...base, stage: 3, due: T0 + DAY, retired: T0 - 5 * DAY } as never; // 斩杀, nothing to do
    expect(ws.map((w) => phoneKind(s, w.id, T0))).toEqual(['due', 'relearn', null, 'relearn', 'pend', null, 'recheck', null]);
    expect(phoneOpenWords(s, T0)).toEqual([ws[0].id, ws[3].id, ws[1].id, ws[4].id, ws[6].id]);
    expect(pickPhoneRound(s, makeRng(1), T0)).toEqual(phoneOpenWords(s, T0));
    // tomorrow the word relapsed today comes too
    expect(phoneOpenWords(s, T0 + DAY)).toContain(ws[2].id);
  });

  it('folds each kind like the field does', () => {
    const s = game();
    s.words[ws[1].id] = { ...base, stage: 2, lapsed: true, due: T0 - DAY, lastSeen: T0 - DAY } as never;
    s.words[ws[3].id] = { ...base, stage: 3, due: T0 - 10 * DAY, ivl: 2 * DAY, fix: 0, ctx: 0 } as never;
    s.words[ws[4].id] = { ...base, stage: 2, due: T0 + DAY, pend: T0 - DAY } as never;
    s.words[ws[6].id] = { ...base, stage: 3, due: T0 + DAY, retired: T0 - 31 * DAY } as never;
    s.words[ws[5].id] = { ...base, stage: 2, due: T0 + DAY, pend: T0 - DAY } as never;
    const at = T0 - 60_000;
    const ev = (id: number, w: string, result: ReviewEvent['result']): ReviewEvent => ({ id, word: w, result, at });
    const r = foldReviews(s, [ev(1, ws[1].id, 'clean'), ev(2, ws[3].id, 'wrong'), ev(3, ws[4].id, 'clean'), ev(4, ws[6].id, 'clean'), ev(5, ws[5].id, 'wrong')]);
    expect(r.applied).toBe(5);
    expect(r.lines.map((l) => l.kind)).toEqual(['relearn', 'relearn', 'pend', 'recheck', 'pend']);
    // 复发 written right: 归名 again, restarting the adaptive gaps
    const a = s.words[ws[1].id];
    expect(a.stage).toBe(3);
    expect(a.lapsed).toBeUndefined();
    expect(a.ivl).toBe(CONFIG.srs.adaptive.restart);
    expect(a.relapse).toBe(1);
    // overdue 归名 written wrong: 复发, not again today
    const b = s.words[ws[3].id];
    expect(b.stage).toBe(2);
    expect(b.lapsed).toBe(true);
    expect(phoneKind(s, ws[3].id, T0)).toBeNull();
    expect(phoneKind(s, ws[3].id, T0 + DAY)).toBe('relearn');
    // 待确认 right → 斩杀; 回响 right → 永久
    expect(s.words[ws[4].id].retired).toBeTruthy();
    expect(s.words[ws[4].id].pend).toBeUndefined();
    expect(s.words[ws[6].id].sure).toBe(true);
    // 待确认 wrong → back to the normal reviews
    expect(s.words[ws[5].id].pend).toBeUndefined();
    expect(s.words[ws[5].id].retired).toBeUndefined();
  });

  it('skips a row the computer already settled', () => {
    const s = game();
    s.words[ws[4].id] = { ...base, stage: 2, due: T0 + DAY, retired: T0 - 3600_000 } as never;
    expect(applyReviewEvent(s, { id: 1, word: ws[4].id, result: 'clean', at: T0 - 60_000 })).toBeNull();
  });
});

describe('每天提醒我 (1.0.67)', () => {
  it('makes a daily repeating event at the chosen time', () => {
    const from = new Date(2026, 11, 9, 21, 30);
    expect(nextAt('20:00', from).getDate()).toBe(10);
    expect(nextAt('22:15', from).getDate()).toBe(9);
    const ics = reminderIcs('20:00', 'https://example.org/m/', from);
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('DTSTART:20261210T200000');
    expect(ics).toContain('URL:https://example.org/m/');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});

describe('iPhone 日历提醒 (1.0.70)', () => {
  it('static files: one per hour, fixed past start, daily', async () => {
    const { staticReminderIcs, REMIND_HOURS } = await import('../src/mobile/reminder');
    expect(REMIND_HOURS[0]).toBe(6);
    expect(REMIND_HOURS[REMIND_HOURS.length - 1]).toBe(23);
    const ics = staticReminderIcs(7, 'https://example.org/m/');
    expect(ics).toContain('DTSTART:20261201T070000');
    expect(ics).toContain('UID:wk-m-daily-07@wortklinge');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(staticReminderIcs(7, 'https://example.org/m/')).toBe(ics);
  });
});
