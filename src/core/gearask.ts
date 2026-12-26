// What two of a weapon's 大词条 ask once the monster is down (1.0.125; 游戏设计 九): 追写, one more whole sentence of its own, and
// 影读, a sentence of its by ear alone, said back (or written down where nobody can speak). Each comes once a fight and only of a
// single monster in the field. Neither is a turn: nothing hits you, and a miss is not held against the word. What they earn
// is paid with the harvest.

import { flat } from './askOrder';
import { noteAsk, ownWritten, gradeQuestion, lineKey, wholeLeft, type Battle, type LogLine, type Question, type TurnReport } from './combat';
import { EXAMPLES, parse } from './cloze';
import { CONFIG } from './config';
import { fxEarn, fxIn, gearOnAnswer, gearOnShadow } from './gearfx';
import { FX, MORE_NEAR } from './gearlines';
import { normalize } from './grading';
import { pick, type Rng } from './rng';
import { isPattern } from './satzmuster';
import { shadowScore } from './shadow';
import { reviewedByWriting } from './srs';
import type { GameState } from './state';
import type { Word } from './types';
import { countKind } from './whole';

export interface Extras {
  more?: Question;
  shadow?: Question;
}

/** The longest sentence to say back from memory, in words. */
const SHADOW_MAX = 10;

interface Line {
  de: string;
  zh: string;
}
const linesOf = (w: Word): Line[] =>
  (EXAMPLES[w.id] ?? []).flatMap((l) => {
    const p = parse(l);
    return p ? [{ de: `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim(), zh: p.zh ?? '' }] : [];
  });

/** Written down it is a dictation: a sentence that this fight has not shown, nor the one the monster is mumbling or mumbled on
 *  the last page; if it can be, one that it has not begun to say at all. */
function unseen(b: Battle, xs: Line[], rng: Rng): Line | null {
  const mumbled = [b.justSaid?.full, flat(b.intent?.full)];
  const left = xs.filter((x) => !b.shownLines?.includes(lineKey(x.de)) && !mumbled.includes(flat(x.de)));
  const quiet = left.filter((x) => !b.saidLines?.includes(lineKey(x.de)));
  return left.length ? pick(rng, quiet.length ? quiet : left) : null;
}

/** What is left to ask of this monster. `line`: the sentence that was just on the paper; 影读 says that one, else one of the
 *  word's own. `sound`: a German voice reads. `written`: nobody can speak, 影读 is written down. */
export function extrasOf(s: GameState, b: Battle, rng: Rng, line: string, at: { sound: boolean; written?: boolean }): Extras {
  const w = b.word, out: Extras = {};
  if (!b.trip || b.outcome === 'lose' || b.outcome === 'fled' || b.tutorial || b.elite || b.phrase || b.letterMon) return out;
  if (fxIn(s, b, 'more') && !b.extraDone?.more && !isPattern(w)) {
    const q = wholeLeft(s, b, rng, '追写 · ');
    if (q) out.more = { ...q, extra: 'more' };
  }
  if (fxIn(s, b, 'shadow') && !b.extraDone?.shadow && at.sound) {
    const own = linesOf(w).filter((x) => x.de.split(' ').length <= SHADOW_MAX);
    const l = at.written ? unseen(b, own, rng) : line ? { de: line, zh: linesOf(w).find((x) => normalize(x.de) === normalize(line))?.zh ?? '' } : own.length ? pick(rng, own) : null;
    if (l) out.shadow = { type: 'sentence', extra: 'shadow', prompt: '影读', focus: '🔊 …', listen: l.de, answer: l.de, full: l.de, ...(l.zh ? { clozeZh: l.zh } : {}) };
  }
  return out;
}

/** 追写 written, or what was said (`heard`) or written down after 影读. */
export function extraTurn(s: GameState, b: Battle, q: Question, input: string, heard?: string[]): TurnReport {
  const log: LogLine[] = [], w = b.word, kind = q.extra!;
  (b.extraDone ??= {})[kind] = true;
  let verdict: TurnReport['verdict'], share = 0;
  if (kind === 'shadow') {
    const ok = shadowScore(q.answer!, heard ?? [input]) >= CONFIG.shadow.match;
    verdict = { ok, notes: [], correct: q.answer! };
    share = ok ? 1 : 0;
    if (ok) gearOnShadow(s, b, log);
    noteAsk(b, q, null, ok, q.answer!);
  } else {
    const v = (verdict = gradeQuestion(s, b, q, input));
    const clean = verdict.ok && (verdict.read?.as ?? 'right') === 'right';
    share = clean ? 1 : verdict.ok ? MORE_NEAR : 0;
    if (clean) {
      // The whole sentence by heart, with its word in it: that word can be written.
      const own = ownWritten(b, q, v.word);
      b.wrote = b.wroteClean = b.lastKillTyped = true;
      b.writeOk = (b.writeOk ?? 0) + 1;
      reviewedByWriting(s, w);
      gearOnAnswer(s, b, { own, whole: true }, log);
    }
    if (q.whole) s.flags.wholeDone = countKind(String(s.flags.wholeDone ?? ''), q.whole.kind);
    noteAsk(b, q, 3, verdict.ok, verdict.correct);
  }
  const pay = share ? fxEarn(s, b, kind, share) : 0;
  if (pay) log.unshift({ text: `${FX[kind].zh}：这一场的收获 +${Math.round(pay * 100)}%。`, tone: 'good' });
  b.log.push(...log);
  return { correct: verdict.ok, verdict, playerDamage: 0, crit: false, newSpell: false, monsterDamage: 0, parried: false, element: null, log, outcome: b.outcome, readRight: false, kills: [], killer: null };
}
