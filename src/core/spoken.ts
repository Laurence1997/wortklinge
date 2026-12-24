// Numbers and clock times the way people say or write them, all in one spelling, for judging free answers: „halb elf“,
// „halb 11“, „10:30 Uhr“ and „zehn Uhr dreißig“ are the same time, „fünfundvierzig Euro“ is „45 Euro“.
// Works on normalize()d text (lower case, ä → ae, punctuation → spaces, so 10:30 reads „10 30“).

const SMALL: Record<string, number> = {
  null: 0, eins: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12,
  dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19,
  zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90,
};

/** fuenfundzwanzig → 25, zweitausend → 2000; „ein“ stays a word (it is mostly the article). null = not a number. */
export function numberOf(w: string): number | null {
  if (/^\d+$/.test(w)) return Number(w);
  if (w in SMALL) return SMALL[w];
  for (const [name, size] of [['tausend', 1000], ['hundert', 100]] as const) {
    const at = w.indexOf(name);
    if (at < 0) continue;
    const front = w.slice(0, at), back = w.slice(at + name.length).replace(/^und(?=.)/, '');
    const a = !front || front === 'ein' ? 1 : numberOf(front);
    const b = back ? numberOf(back) : 0;
    return a === null || b === null ? null : a * size + b;
  }
  const m = /^(ein|zwei|drei|vier|fuenf|sechs|sieben|acht|neun)und(zwanzig|dreissig|vierzig|fuenfzig|sechzig|siebzig|achtzig|neunzig)$/.exec(w);
  return m ? (m[1] === 'ein' ? 1 : SMALL[m[1]]) + SMALL[m[2]] : null;
}

const before = (h: string) => String(Number(h) - 1 || 12);

/** The same text with every number in digits and every clock time as „hours minutes“ (halb elf → 10 30). */
export function inDigits(normalized: string): string {
  return normalized
    .split(' ')
    .map((t) => numberOf(t) ?? t)
    .join(' ')
    .replace(/\bein uhr\b/g, '1 uhr')
    .replace(/\bhalb (\d+)\b/g, (_, h) => `${before(h)} 30`)
    .replace(/\b(?:dreiviertel|3 ?viertel) (\d+)\b/g, (_, h) => `${before(h)} 45`)
    .replace(/\bviertel nach (\d+)\b/g, '$1 15')
    .replace(/\bviertel vor (\d+)\b/g, (_, h) => `${before(h)} 45`)
    .replace(/\bviertel (\d+)\b/g, (_, h) => `${before(h)} 15`)
    .replace(/\b(\d+) uhr (\d+)\b/g, '$1 $2');
}

/** Both spellings of an answer; a pattern may fit either. */
export function readings(normalized: string): string[] {
  const d = inDigits(normalized);
  return d === normalized ? [normalized] : [normalized, d];
}
