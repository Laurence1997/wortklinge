// Writes public/m/remind/HH.ics (1.0.70): the daily reminders an iPhone opens from a web address. Run with
// `npx vite-node scripts/build_reminders.ts` after changing src/mobile/reminder.ts.
import { mkdirSync, writeFileSync } from 'fs';
import { REMIND_HOURS, staticReminderIcs } from '../src/mobile/reminder';

const dir = new URL('../public/m/remind/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const h of REMIND_HOURS) writeFileSync(new URL(`${String(h).padStart(2, '0')}.ics`, dir), staticReminderIcs(h, 'https://wortklinge.myreverielab.com/m/'));
console.log(`wrote ${REMIND_HOURS.length} files`);
