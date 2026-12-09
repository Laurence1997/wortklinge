// 每天提醒我 (1.0.67, Lucas 2026-12-09 按推荐 7): a daily calendar reminder as an .ics file the phone's calendar imports.
// Free, no server, no push: the calendar app rings at the chosen time and the event links back to /m.

const pad = (n: number) => String(n).padStart(2, '0');

/** Local date-time without a zone (the phone's calendar reads it in its own time zone): 20261210T200000. */
function floating(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}
function utc(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** The first time `hhmm` (e.g. "20:00") comes after `from`. */
export function nextAt(hhmm: string, from: Date): Date {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  const hh = m ? Math.min(23, Number(m[1])) : 20;
  const mm = m ? Math.min(59, Number(m[2])) : 0;
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), hh, mm, 0, 0);
  if (d.getTime() <= from.getTime()) d.setDate(d.getDate() + 1);
  return d;
}

/** A daily repeating event at `hhmm`, with an alarm at its start, linking to `url`. CRLF line ends (RFC 5545). */
export function reminderIcs(hhmm: string, url: string, from = new Date()): string {
  const start = nextAt(hhmm, from);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wortklinge//m//ZH',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:wk-m-daily-${start.getTime()}@wortklinge`,
    `DTSTAMP:${utc(from)}`,
    `DTSTART:${floating(start)}`,
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:失语纪元 · 今天这一组（约 10 分钟）',
    `DESCRIPTION:打开 ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:失语纪元 · 今天这一组',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** iPhone (1.0.70, Lucas 2026-12-09「我换 iPhone 了」): Safari adds an .ics to the calendar only when it is opened
 *  from a web address, not from a file made in the page. So /m/remind/HH.ics are static files, one per whole hour
 *  (REMIND_HOURS), starting on a fixed past day and repeating daily. scripts/build_reminders.ts writes them. */
export const REMIND_HOURS = Array.from({ length: 18 }, (_, i) => i + 6);
export function staticReminderIcs(hour: number, url: string): string {
  const hh = String(hour).padStart(2, '0');
  return reminderIcs(`${hh}:00`, url, new Date(2026, 11, 1, 0, 0, 0)).replace(/UID:wk-m-daily-\d+@wortklinge/, `UID:wk-m-daily-${hh}@wortklinge`).replace(/DTSTAMP:\S+/, 'DTSTAMP:20261201T000000Z');
}
