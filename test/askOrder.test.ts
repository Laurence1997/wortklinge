// 一场里的出题顺序 (Lucas 2026-12-25; 游戏设计「总规则 · 一场里的出题顺序」). Every kind of monster is fought at every stage of
// the game, 8 answers in 10 right, and each question is held against the four rules:
//   1 a word monster asks its own word and the grammar of its own sentences, nothing of another word;
//   2 what was answered right is not asked again in that fight: neither the same question nor the same form to write;
//   3 an answer that stands on the last page is not asked next;
//   4 the next question is never easier: write the word → its other forms → sentences and grammar.
// Rule 1 was made once before and came back broken a month later (1.0.13 → 1.0.50) because nothing checked it. So this file
// judges by what stands on the screen, never by the notes the fight keeps for itself (b.asks, b.justShown): a mistake in
// those shows up here too.
//
// Kept on purpose, with the numbers of the design doc:
//   ① right after the page of a new word, and after a miss, the same word is asked at once, in another sentence (a new
//     word of an article has no page: the question for its meaning in there stands for it);
//   ② moves the player picks (技能, 终结技) ask what they say they ask;
//   ③ special monsters ask questions of their own (notices, listening, 镜像 …), each still only until it is right;
//   ④ 残句: a missed whole sentence goes back to its half, then whole again;
//   ⑤ the teaching fights; ⑥ bosses may ask for the same thing in another way (below);
//   ⑦ before typing opens (level 1), several choices have the same answer;
//   ⑧ the last open question of a notice or a letter comes again at once: there is nothing left to put between;
//   ⑩ the 大词条 of a weapon (1.0.125): 改一次 lets one answer be put right on the spot (what it was is not shown); 只听 asks
//     the first question of a known word by ear alone, still for that word; 追写 adds one whole sentence after the fight
//     that the fight has not shown (and so does 影读 where it is written down); 隔空点名: the name called out on the map is
//     the first answer, then it goes on as usual.
//   After a miss with nothing else left, 听整句选意思 (a choice) stands between the two tries; 选德语 only for a word with
//   no sentence to spare; when these are used up too, the same comes again at once, with a hint. The other half of a
//   接句怪's sentence is asked once: missed with nothing else left, the monster goes. A sentence let through with a slip in the word itself is a miss of the word.
//
// More fights: ASK_N=20 npx vitest run test/askOrder.test.ts
import { beforeAll, describe, expect, it } from 'vitest';
import { assignRule, ELITE_RULES, type EliteRule } from '../src/core/eliteRules';
import { B2_MON, type B2Mon } from '../src/core/b2mons';
import { lineBack, quietOnes, sayEachOther } from '../src/core/askOrder';
import { EXAMPLES, parse } from '../src/core/cloze';
import {
  alignPairs, autoPhase, availableMoves, chorusMates, lineLeaks, linkPack, makeQuestion, meet, meetDue, meetPage, monsterStats, moveReady, needsPhase, phaseRight, phaseShown, phraseCards,
  poolReady, resolveTurn, rollSaying, sayName, shoutLine, stanceFirst, stancesFor, startBattle, startPhraseBattle, toDungeon, type Battle, type Question,
} from '../src/core/combat';
import { markBoard } from '../src/core/gram/boards';
import { floorRun, floorsOf, type DungeonKind } from '../src/core/gram/dungeons';
import { GRAM_SYSTEMS, gramOwn } from '../src/core/gram/hook';
import { normalize } from '../src/core/grading';
import { extrasOf } from '../src/core/gearask';
import { findUse } from '../src/core/journal';
import { makeItem } from '../src/core/loot';
import { applyWin } from '../src/core/outcomes';
import { makeRng, type Rng } from '../src/core/rng';
import { isPattern } from '../src/core/satzmuster';
import { combatSkills } from '../src/core/skillPool';
import { newGame, type GameState } from '../src/core/state';
import type { Move, RegionNo, Word } from '../src/core/types';
import { has } from '../src/core/unlocks';
import { WHOLE, wholeFor } from '../src/core/whole';
import { loadArticlesB1, loadArticlesB2, loadArticlesC1 } from '../src/data/articlesB2';
import { loadPassages } from '../src/data/passages';
import { PERFEKT } from '../src/data/perfekt';
import { fullForm, hasArticleQuestion, WORD_BY_ID, WORDS } from '../src/data/words';
import { hasMirror } from '../src/core/gram/mirror';
import { pronMonOk } from '../src/core/pron';
import { hasWordIn } from './wordIn';

/** Before a release: ASK_N = times as many fights, ASK_SEED = other ones than usual. */
const SCALE = Number(import.meta.env.ASK_N ?? 1);
const SEED = Number(import.meta.env.ASK_SEED ?? 0);
const DAY = 864e5;

// ---- what stands on the screen ------------------------------------------------------------------------

/** Letters only: no case, no marks, ae for ä. */
const flat = (x: string | undefined): string => normalize((x ?? '').replace(/_{3,}/g, ' ')).replace(/[^a-z0-9\u3400-\u9fff]+/g, ' ').trim();
const holds = (text: string, part: string): boolean => !!part && ` ${text} `.includes(` ${part} `);

const ENDINGS: Record<string, string> = { e: 'die', en: 'den', em: 'dem', er: 'der', es: 'des' };

/** The form a typed answer is, for a noun with the definite article: einen, meinen and den Raum are one thing to write. */
function form(w: Word, answer: string): string {
  const t = flat(answer).split(' ');
  const m = w.art && t.length > 1 ? /^(?:k?ein|mein|dein|sein|ihr|unser|eur|euer)(e|en|em|er|es)?$/.exec(t[0]) : null;
  if (m && t[0] !== 'euer') t[0] = m[1] ? ENDINGS[m[1]] : w.art === 'das' ? 'das' : 'der';
  // siehst … aus, siehst aus and siehst (Du ___ müde aus.) are one form of aussehen.
  if (w.pos === 'v' && t.length > 1 && !/^(sich|zu)$/.test(t[0]) && flat(w.de).replace(/^sich /, '').startsWith(t.slice(1).join(''))) return t[0];
  return t.join(' ');
}
const DEFINITE = /^(der|die|das|den|dem|des)$/;
/** Words that a sentence repeats without giving anything away. */
const SMALL = /^((k|m|d|s)?ein|ihr|unser|eure?|dies|jed|jen|welch|solch|all|dies)(e[nmrs]?)?$|^(ihnen|dich|sich|euch|nach|ueber|unter|fuer|auch|aber|oder|wenn|dass|weil|nicht|noch|schon|dann|dort|hier|sehr|doch|damit|davon|darauf|beim|vom|zum|zur)$/;
const noArticle = (x: string): string => x.replace(/^(der|die|das|den|dem|des) /, '');
/** … nor what stands in front of the noun: keine unangenehmen Zwischenfälle, die Zwischenfälle. */
const nounOnly = (w: Word, x: string): string => (w.art ? x.split(' ').pop()! : noArticle(x));

/** What is typed into a question that wants a word written: its answer, for 「它问…」 what goes into the blank of the
 *  frame on the paper (Ich habe ___.); undefined for a choice or a whole sentence. */
function typedInto(q: Question): string | undefined {
  if (q.write === 'slot' && q.slot) {
    const [a, z] = q.slot.frame.split('___');
    return q.answer!.slice(a.length, q.answer!.length - z.length);
  }
  return q.options || q.write || q.type === 'sentence' || q.pat ? undefined : q.gram?.answer ?? q.answer;
}

/** Special monsters' own questions (③) and the player's own moves (②). */
const picked = (move: Move): boolean => move === 'skill' || move === 'sentence';
const ownKind = (b: Battle, q: Question): boolean =>
  !!b.phrase || !!b.letterMon || !!q.echo || q.type === 'saying' || (!!q.gram && (!!q.gram.special || ['notice', 'listen', 'blind', 'struct', 'mirror'].includes(q.gram.sys) || !!b.gramDungeon));

/** 0 choose · 1 write the word · 2 another form of it · 3 a sentence, or the grammar of one of its sentences. */
function step(w: Word, q: Question): 0 | 1 | 2 | 3 {
  if (q.gram || q.type === 'sentence' || q.write) return 3;
  if (q.options) return 0;
  if (q.type === 'conj' || q.type === 'plural' || q.pron) return 2;
  const f = form(w, q.answer ?? '');
  return f === flat(fullForm(w)) || f === flat(w.de) ? 1 : 2;
}

const AUX = { haben: 'habe hast hat haben habt hatte hatten', sein: 'bin bist ist sind seid war waren' };

/** 完成时怪: the page (its parts between ¦) has a sentence with the participle and the haben / sein it asks for. */
function auxOn(b: Battle, page: string): boolean {
  const e = b.perfekt ? PERFEKT[b.word.de] : undefined;
  return !!e && page.split(' ¦ ').some((x) => holds(x, flat(e.pp)) && AUX[e.aux].split(' ').some((a) => holds(x, a)));
}

/** The answer of a grammar gap between its neighbours (ein glas wasser). At the edge of a sentence one is enough: after
 *  「Er möchte am Abend Gitarre spielen.」 no 「___ Abend lese ich.」. */
function spotOf(q: Question): string {
  const bare = (x: string): string => x.replace(/（[^）]*）/g, '').trim();
  const [left, right, more] = q.gram ? q.gram.focus.split(/_{3,}/) : [];
  if (left === undefined || right === undefined || more !== undefined) return '';
  const a = /[.?!:–—]$/.test(bare(left)) ? '' : flat(bare(left)).split(' ').pop(), z = /^[.?!]/.test(bare(right)) ? '' : flat(bare(right)).split(' ')[0];
  return a || z ? `${a} ${flat(q.answer)} ${z}`.trim() : '';
}

/** What makes two questions the same one to the player: the task, what is heard or read, the right answer. */
const face = (q: Question): string =>
  [q.type === 'steady' ? 'choose' : q.type, q.write, q.scrambled ? 'letters' : flat(q.write === 'order' ? q.full : q.focus), flat(q.listen), flat(q.gram?.prompt), flat(q.gram?.passage), q.type === 'conj' ? flat(q.prompt) : '', flat(q.answer)].join('|');

/** One monster's fight as the player saw it. */
interface Seen {
  /** Printed when a rule is broken. */
  story: string[];
  right: Set<string>;
  /** Questions that were missed; the last of them on the grammar or the order of one of its sentences. */
  wrong: Set<string>;
  lost?: { face: string; line: string; spot: string };
  /** The last question was one by ear, which stands between two tries at another. */
  ear?: boolean;
  forms: Set<string>;
  /** Sentences that were a right answer as a whole (put in order, written, nicht put in its place). */
  whole: Set<string>;
  /** Sentences whose meaning was picked right. */
  heard: Set<string>;
  /** What was answered right, and its sentence. */
  gaps: Array<{ line: string; a: string }>;
  /** The hardest step answered right; whether its word was written right; whether its article (a 完成时怪: haben / sein with
   *  the participle) has been on screen. */
  top: number;
  wrote: boolean;
  /** Its word stood in a sentence that was taken for right, perhaps with a slip elsewhere. */
  inLine?: boolean;
  article: boolean;
  /** Everything on the last page, and which of it are whole sentences. */
  page: string;
  lines: string[];
  /** What the monster said on it with only its own word mumbled, and that sentence whole (the page did not give it back). */
  said?: { line: string; full: string };
  /** The question a finisher or a skill has just taken the place of: its sentence, and what is read in its task. */
  paper: string[];
  last?: { face: string; ok: boolean; form?: string };
  /** What was missed before the 选德语 that stands between two tries. */
  retry?: string;
  level: number;
  /** This level can type; the page of a new word was just read. */
  typing: boolean;
  fresh?: boolean;
}

/** The player picks moves of their own as well (see kept). */
let freely = false;
const broken: string[] = [];
const met = new Set<string>();

function check(b: Battle, q: Question, move: Move, m: Seen, stance: boolean): void {
  const w = b.word;
  const bad = (rule: string) => broken.push(`${rule}\n    ${m.story.join('\n    ')}`);
  if (q.review || q.partner) bad('1 别的词的题混进来了');
  const line = q.gram?.full ?? q.full;
  const rewrite = q.gram?.sys === 'rewrite';
  if (q.gram && (rewrite || !ownKind(b, q)) && line) {
    const own = (EXAMPLES[w.id] ?? []).some((x) => {
      const p = parse(x);
      return !!p && flat(p.before + p.blank + p.after) === flat(line);
    });
    if (!own && !hasWordIn(line, w) && !(rewrite && hasWordIn(q.focus, w))) bad(`1 语法题的句子里没有这个词：${line}`);
  }
  // 改写怪 while the whole sentence is typed, it must not be saying it (half a sentence of three words or more).
  if (rewrite && flat(b.intent.line).split(' ').length > 2 && holds(flat(q.answer), flat(b.intent.line))) bad(`3 要写的整句，怪正说着前半句：${b.intent.line}`);
  // A choice whose answer is the word that was just written (desto → je mehr, ___ besser).
  if (q.gram && q.options && !ownKind(b, q) && m.forms.has(flat(q.answer))) bad(`2 已经写对的「${q.answer}」又拿来选`);
  // The verb or the adjective to write stands in the same sentence once more.
  if (q.gram && !q.gram.lock && /^[a-zäöüß]{4,}$/i.test(q.answer ?? '') && !SMALL.test(flat(q.answer)) && holds(flat(q.focus.replace(/（[^）]*）/g, ' ')), flat(q.answer))) bad(`3 要填的「${q.answer}」就写在同一句里：${q.focus}`);
  if (q.type === 'saying' && m.wrote && flat(q.say!.b) === flat(w.de)) bad(`2 已经写对的「${q.say!.b}」又当下半句要写一遍`);
  // 接句怪: its sentence was put in another order or filled in a moment ago (Der Kurs findet heute in … Raum drei statt.).
  if (q.type === 'saying' && !b.phrase && holds(m.page, flat(q.say!.b))) bad(`3 要接的下半句「${q.say!.b}」刚在上一页露过`);
  // 终结技 asks a whole sentence: one of the last page only when the word has no other.
  // (Nor the one of the question it takes the place of, which was on the paper until the key was pressed.)
  const lately = [...m.page.split(' ¦ '), ...m.paper];
  if (move === 'sentence' && q.type === 'sentence' && !q.undWord && q.answer && lately.some((x) => holds(x, flat(q.answer)))) {
    const other = !isPattern(w) && wholeFor(w, m.level < WHOLE.full ? ['short'] : ['zh', 'conj', 'front'], { level: m.level, met: () => true, seen: () => false, rng: () => 0, given: (x) => lately.some((y) => holds(y, flat(x))) || m.whole.has(flat(x)) });
    if (other) bad(`3 终结技要写的整句刚在上一页露过，它还有别的：${other.answer}`);
  }
  if (move === 'sentence' && q.type === 'sentence' && !q.undWord && q.answer) {
    // One that was written right as a whole comes back only when it has no other.
    if (m.whole.has(flat(q.answer)) && !isPattern(w) && wholeFor(w, m.level < WHOLE.full ? ['short'] : ['zh', 'conj', 'front'], { level: m.level, met: () => true, seen: () => false, rng: () => 0, given: (x) => m.whole.has(flat(x)) })) bad(`2 终结技要写的整句已经写对过，它还有别的`);
    // What it shouts is not the beginning of that sentence, or the page does not show it.
    const cry = flat(b.intent.line);
    if (cry.includes(' ') && holds(flat(q.answer), cry) && !lineLeaks(b.intent.line, q)) bad(`3 终结技要写的整句，怪正说着前半句：${b.intent.line}`);
  }
  if (move === 'sentence' && q.write === 'link' && !(b.pluralMon ? b.wrote : m.wrote || m.inLine)) bad('4 连句的两句话里写着它，它还没写过');
  const same = face(q);
  // (墨水风暴 pressed twice in one fight writes the same forms again; 稳住 has another sentence unless all were heard,
  // written, or are being shouted.)
  const shout = b.saying ? flat(`${b.saying.a} ${b.saying.b}`) : '';
  const heardAll = (q.type === 'steady' || q.type === 'pickZh') && !!q.full && (EXAMPLES[w.id] ?? []).every((x) => {
    const p = parse(x), l = flat(p ? p.before + p.blank + p.after : x);
    // (In a 秘境 it leaves out those that say what the locks still ask for.)
    return !!b.gramDungeon || m.heard.has(l) || m.whole.has(l) || l === shout || lately.some((y) => holds(y, l));
  });
  if (m.right.has(same) && !b.phrase && move !== 'sentence' && q.type !== 'storm' && !heardAll) bad('2 答对过的同一题又问'); // ④
  if (picked(move)) return;
  const last = m.last;
  // Das war … mmh …. stood on the last page: no 「Das ___ kein schönes Erlebnis.」, nor what the whole sentence means. (By ear
  // it is asked once more when the word has no other sentence.)
  if (m.said && !q.whispered && [flat(q.listen), flat(line)].includes(m.said.full)) {
    const other = (EXAMPLES[w.id] ?? []).some((x) => {
      const p = parse(x), l = flat(p ? p.before + p.blank + p.after : x);
      return l !== m.said!.full && l !== shout && !m.heard.has(l) && !m.whole.has(l) && !lately.some((y) => holds(y, l));
    });
    if (q.type === 'pickZh' ? other && !b.gramDungeon : (flat(q.answer) === m.said.full && m.said.line !== 'mmh') || holds(m.said.line, flat(typedInto(q) ?? q.answer))) bad(`3 怪刚在上一页说过这一句，只含糊了它自己的词：${m.said.line} → ${q.answer}`);
  }
  // Two by ear in a row: the first was to stand between two tries, so the missed one is next (unless the last page said it).
  const { lost } = m;
  if (m.ear && last && !last.ok && q.type === 'pickZh' && q.listen && lost && !m.right.has(lost.face) && !m.lines.includes(lost.line) && m.said?.full !== lost.line && !holds(m.page, lost.spot)) bad(`4 听整句答错了，又连着听一句，写错的那一题还等着：${lost.line}`);
  const oneLeft = !!b.notice && q.gram?.sys === 'notice'; // ⑧
  if (last?.face === same && !last.ok && !oneLeft && !q.whispered) bad('2 刚答错的同一题马上原样再问');
  if (last?.face.startsWith('typed|') && !last.ok && q.type === 'cloze' && !q.write && !q.options && !q.whispered && flat(q.full) === flat(q.answer)) bad('2 整句就是这个词，和刚答错的默写是同一题');
  // (Let through with a slip in the word itself: after a miss its gap in there is the only other question.)
  // (锁链: which case comes after auf cannot be read off the sentence.)
  if (line && m.whole.has(flat(line)) && !b.phrase && last?.ok !== false && !(q.gram?.lock && !holds(flat(line), flat(q.answer)))) bad(`2 整句已经答对过，又拿这一句来问：${line}`);
  if (q.gram?.sys === 'hinHer' && m.wrote && flat(w.de).startsWith(flat(q.answer))) bad(`3 要填的「${q.answer}」就在刚写过的词里`);
  // Nothing else left: one that was missed, with a hint. (When the player asks for the hint, it looks the same with a word
  // that has one sentence: its 改成完成时 was missed, then 墨水风暴 on the very sentence.)
  const hintAgain = !!q.whispered && last?.ok === false && (move !== 'whisper' || last.face === same || ((EXAMPLES[w.id] ?? []).length < 2 && m.wrong.has(same)));
  const typed = typedInto(q);
  const samePlural = q.type === 'plural' && w.pl === w.de; // der Besucher, die Besucher: the letters are not the question
  if (typed && !ownKind(b, q)) {
    const f = form(w, typed);
    if (m.forms.has(f) && !samePlural) bad(`2 已经写对的「${f}」又要写一遍`);
    // ① a miss, or the page of a new word, may be followed by the same word.
    // (An article alone stands on every page: it is given away by the word behind it, die Hauptrolle.)
    const given = q.gram && DEFINITE.test(flat(typed)) ? `${flat(typed)} ${flat(q.gram.focus.split(/_{3,}/)[1]).split(' ')[0]}`.trim() : w.pos === 'v' ? f : flat(typed);
    // (Einige ___ Leute（dieser，这些） → dieser: the task names it, which ending it takes is the question.)
    // (So is Alle ___ meinen Namen falsch ___.（aussprechen） → sprechen … aus: where its two parts stand is the question.)
    const named = !!q.gram && (holds(flat((q.focus.match(/（[^）]*）/g) ?? []).join(' ')), flat(typed)) || (w.pos === 'v' && f !== flat(w.de) && flat(w.de).endsWith(f)));
    // (After a miss the same form in another sentence is the point. Another form that the page shows is given away as well.)
    const retried = last?.ok === false && (!m.wrote || (!!last.form && nounOnly(w, last.form) === nounOnly(w, f)));
    if (last && !retried && !samePlural && !named && !hintAgain && m.retry !== same && holds(m.page, given)) bad(`3 答案「${typed}」刚在上一页露过`);
  }
  // Kann ich bitte ein Glas Wasser haben? is on the page: no 「Ein ___ Wasser, bitte.」
  const right = q.gram?.focus.split(/_{3,}/)[1], spot = spotOf(q);
  // Er kann sich ___ kaufen. → kein Auto. After that no 「Er kann sich ___ Auto kaufen.」, nor 「Wir haben ___ Auto.」 → kein.
  if (right !== undefined && !ownKind(b, q)) {
    const a = flat(q.answer), next = `${a} ${flat(right).split(' ')[0]}`;
    if (m.gaps.some((x) => (!!line && x.line === flat(line) && holds(x.a, a)) || (next !== `${a} ` && holds(x.a, next)))) bad(`2 写对过的空，又问其中的「${q.answer}」`);
  }
  if (!hintAgain && holds(m.page, spot)) bad(`3 要填的「${spot}」刚在上一页露过`);
  // Ich komme auch mit. was just put in order: all of Ich komme auch. stands in it.
  const wrote = q.write === 'order' || q.type === 'sentence' ? flat(q.answer) : '';
  if (last?.ok && wrote && !b.phrase && m.lines.some((x) => holds(x, wrote))) bad(`3 要写的整句「${q.answer}」刚在上一页露过`);
  if (q.gram?.lock) {
    // 锁链: three questions on one sentence, each only while its answer has not been read. (sich is part of the verb's name,
    // sich freuen; which form its subject takes is the question. So it is after 墨水风暴 on beeilst dich.)
    if (last?.ok && flat(q.answer) !== 'sich' && !(last.face.startsWith('storm|') && /^(mich|dich|uns|euch)$/.test(flat(q.answer))) && holds(m.page, flat(q.answer))) bad(`3 答案「${q.answer}」刚在上一页露过`);
  } else if (line && !b.phrase && m.lines.includes(flat(line)) && !hintAgain && !(heardAll && last?.ok === false)) bad(`3 这句话刚在上一页整句露过：${line}`);
  if (typed && !q.gram && !q.pron && !q.whispered && !q.scrambled && w.pl !== w.de) {
    // (CD, DVD: the Chinese has the same letters.)
    if (holds(flat(`${q.prompt} ${q.focus}`), flat(typed)) && !/^[A-Z]{2,}$/.test(typed)) bad(`3 答案「${typed}」就写在题面上`);
    if (!lineLeaks(b.intent.line, q) && holds(flat(b.intent.line), flat(typed))) bad(`3 答案「${typed}」就在怪说的话里`);
  }
  // While the article is picked its line is on screen (in the answer phase the page hides a line that has the answer in it).
  if (stance && lineLeaks(b.intent.line, q)) bad(`3 选冠词的时候，怪说的话里就有这题的答案「${q.answer}」`);
  if (q.gram && line && flat(line) === flat(fullForm(w)) && m.article) bad('4 冠词写过或看过，又按词尾选冠词');
  if (stance && m.article) bad(b.perfekt ? '3 haben / sein 刚露过，又要选' : '4 冠词写过或看过，又要选冠词');
  if (m.fresh && (q.options || q.gram)) bad('4 刚看完新词这一页，下一题不是写它');
  if (ownKind(b, q)) return;
  const at = step(w, q);
  if (at === 0 && m.wrote && (last?.ok || q.type === 'pickDe')) bad('4 写对这个词以后又出选择题');
  // Once typing is open a choice only stands between two tries at the same word (a new word of an article: its meaning).
  if (at === 0 && m.typing && last?.ok !== false && !(b.artCtx && q.type === 'pickZh')) bad('4 能打字了，没答错又出选择题');
  if (at === 1 && m.wrote) bad('4 写对这个词以后又写它本身');
  if (at < 3 && m.top === 3 && last?.ok) bad('4 做过句子又回到单词');
}

// ---- a player ------------------------------------------------------------------------------------------

interface Play {
  s: GameState;
  rng: Rng;
  /** Uses 铭刻, 低语, skills, finishers and 齐鸣 too, not only the plain attack. */
  moves?: boolean;
  /** Share of right answers. */
  acc?: number;
  /** Never gets the other half of a 接句怪's sentence the first time. */
  missSaying?: boolean;
  /** In the field, with whatever big lines its weapon has (⑩). */
  gear?: boolean;
}

const ARTICLE = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|keinen|keinem|keiner)\s/i;

/** The kind of a monster, for the story and for what this file has covered. */
function kindNames(b: Battle): string[] {
  const out: string[] = [];
  const add = (on: unknown, name: string) => on && out.push(name);
  add(b.kind === 'new' && !b.elite, '新词');
  add(b.pluralMon, '复数怪');
  add(b.elite, `精英 ${(b.elite?.seg ?? 0) + 1}`);
  add(b.elite?.rule, `精英规则 ${b.elite?.rule}`);
  add(b.letterMon, '告示信件');
  add(b.notice && !b.letterMon, '文章怪');
  add(b.artCtx, '文章新词');
  add(b.structMon, '结构魔');
  add(b.mirror, '镜像怪');
  add(b.pronMon, '发音怪');
  add(b.echoPair, '回音');
  add(b.listenMon, `听 ${b.listenMon}`);
  add(b.b2Mon, `B2 ${b.b2Mon}`);
  add(b.saying, '接句');
  add(b.perfekt, '完成时');
  add(b.verify, `验证 ${b.verify}`);
  add(b.reviewMon, '复习怪');
  add(b.presumed, '推定会');
  add(b.challenge, '挑战怪');
  add(b.c1, 'C1');
  add(b.phrase, '残句');
  add(isPattern(b.word), '句型怪');
  add(b.gramDungeon, `秘境 ${b.gramDungeon?.kind}`);
  add(b.direct, '直接叫名');
  return out;
}

function wrongFor(q: Question): string {
  const a = q.answer ?? '';
  if (q.options) return q.options.find((x) => x !== a && !q.alts?.includes(x) && !q.gram?.alts?.includes(x)) ?? '';
  if (ARTICLE.test(a)) return a.replace(ARTICLE, (x) => (/^das/i.test(x) ? 'der ' : 'das '));
  return `${a}x`;
}

/** One fight, played the way the battle screen does: page, stance, question, answer. */
function fight(p: Play, pack: Battle[], name: string): void {
  const { s, rng } = p;
  const acc = p.acc ?? 0.8;
  const seen = new Map<Battle, Seen>();
  for (const b of pack) {
    seen.set(b, { story: [`${b.word.id} · ${name} · ${s.level} 级 · ${kindNames(b).join('、')}`], right: new Set(), wrong: new Set(), forms: new Set(), whole: new Set(), heard: new Set(), gaps: [], top: 0, wrote: false, article: false, level: s.level, typing: has(s.level, 'typing'), page: '', lines: [], paper: [] });
  }
  if (p.gear) for (const b of pack) b.trip = true;
  const standing = () => pack.filter((x) => !x.outcome && !x.cutReady); // 可斩杀: one key ends it
  let turns = 0;
  while (standing().length && !pack.some((x) => x.outcome === 'fled' || x.outcome === 'lose')) {
    const b = standing()[0];
    const m = seen.get(b)!;
    if (++turns > 60) {
      broken.push(`打不完\n    ${m.story.join('\n    ')}`);
      return;
    }
    s.hp = 1e6;
    if (needsPhase(b) && b.phase && !phaseRight(b)) b.phase = undefined;
    // 「认识它吗？」 is offered before the page; the page comes when it is declined.
    if (b.directOffer && availableMoves(s, b).length > 1 && rng() < 0.3) b.direct = true;
    if (meetDue(s, b)) {
      const page = meetPage(s, b);
      meet(s, b);
      m.page = [page.de, page.ex?.de, page.pl].map(flat).join(' ¦ ');
      m.article = !!b.word.art || auxOn(b, m.page);
      m.lines = page.ex ? [flat(page.ex.de)] : [];
      m.said = undefined;
      m.last = undefined; // ①
      m.fresh = m.typing;
      m.story.push(`先看一页：${page.de} · ${page.ex?.de ?? ''}`);
    }
    for (const k of kindNames(b)) met.add(k);
    autoPhase(s, b);
    let move: Move = 'attack', skill: string | undefined;
    if ((p.moves || freely) && !b.direct && !b.called) {
      const can = availableMoves(s, b, standing().length, chorusMates(b, pack).length).filter((x) => moveReady(s, b, x));
      const r = rng();
      if (can.includes('sentence')) move = 'sentence';
      else if (r < 0.3 && can.includes('skill')) (move = 'skill'), (skill = choose(rng, combatSkills(s).filter((x) => poolReady(s, b, x))));
      else if (r < 0.45 && can.includes('inscribe')) move = 'inscribe';
      else if (r < 0.65 && can.includes('chorus')) move = 'chorus';
      else if (r < 0.75 && moveReady(s, b, 'whisper')) move = 'whisper';
    }
    // The question of the turn is on the paper before a move is picked for it.
    const first = move === 'sentence' || move === 'skill' ? makeQuestion(s, b, 'attack', rng, undefined, pack.length > 1, pack) : null;
    // (A sentence to write from the Chinese does not stand there.)
    m.paper = [first?.type === 'sentence' && !first.write ? '' : flat(first?.listen ?? first?.full ?? first?.gram?.full), flat(first?.focus)];
    const q = makeQuestion(s, b, move, rng, skill, pack.length > 1, pack);
    const stance = move !== 'skill' && stanceFirst(q, b);
    if (stance) {
      const right = phaseShown(b)!;
      b.phaseAuto = false;
      b.phase = rng() < acc ? right : stancesFor(s.level, b).find((x) => x !== right);
    }
    const ok = !!q.called || rng() < acc && !(p.missSaying && q.type === 'saying' && !m.story.some((x) => x.includes('接句怪：')));
    let input = ok ? q.answer ?? '' : wrongFor(q);
    if (q.type === 'storm') input = q.forms!.map((f) => f.answer + (ok ? '' : 'x')).join('|');
    if (q.write === 'compose') input = ok ? `Ich sehe ${b.word.art === 'der' ? 'den' : b.word.art ?? ''} ${b.word.de}.` : 'x';
    if (q.mates?.length) input = [input, ...q.mates.map((id) => fullForm(WORD_BY_ID[id]) + (rng() < acc ? '' : 'x'))].join('|');
    met.add(`${q.type}${q.write ? ` ${q.write}` : ''}`);
    if (q.byEar) met.add('只听');
    if (q.called) met.add('隔空点名');
    const line0 = b.intent;
    const what = `${m.story.length}. ${stance ? '先选冠词，' : ''}${move === 'attack' ? '' : `【${skill ?? move}】`}${q.prompt} | ${(q.focus ?? '').replace(/\n/g, ' ')} → ${q.answer}`;
    m.story.push(`${what}${line0.line ? `（怪说：${line0.line}）` : ''}`);
    check(b, q, move, m, stance);
    m.fresh = false;
    if (stance && b.perfekt) m.article = true; // of two, the wrong one says which is right
    const logged = b.log.length;
    const r = resolveTurn(s, b, move, q, input, rng, pack);
    // The log names no monster whose word this fight has not spelled out yet: it is still to be written.
    const said = flat(b.log.slice(logged).map((l) => l.text).join(' ¦ '));
    for (const o of pack) {
      if (o !== b && !o.spellSeen && !o.wrote && !o.outcome && !q.mates?.includes(o.word.id) && flat(q.focus).indexOf(flat(o.word.de)) < 0 && holds(said, flat(o.word.de))) broken.push(`记录里写着还没写过的 ${o.word.de}：${said}`);
    }
    m.story[m.story.length - 1] += ok === r.correct ? (ok ? ' ✓' : ' ✗') : r.correct ? ' ✓（判对）' : ' ✗（示范答案判错）';
    const top = m.top;
    note(b, q, move, m, r.correct, line0.full, line0.line, r.crit ? sayName(s, b) : '');
    // Nor does its page show the name of the one beside it that is still to be written.
    for (const o of pack) {
      if (o !== b && !o.outcome && !seen.get(o)!.wrote && !q.mates?.includes(o.word.id) && q.undWord?.id !== o.word.id && [o.word.de, o.word.pl].some((x) => !!x && x !== '-' && m.lines.some((y) => holds(y, flat(x))))) broken.push(`3 这一页写着旁边还没写过的 ${o.word.de}\n    ${m.story.join('\n    ')}`);
    }
    // (Right with a slip: das Koch macht Suppe. The word may be asked again.)
    if (!ok) (m.last!.ok = false), (m.top = top);
    if (r.correct && q.type === 'sentence' && !b.pluralMon && findUse(input, b.word)) (m.inLine = true), (m.wrote ||= ok && q.write !== 'link');
    if (b.artCtx && q.type === 'pickZh' && !q.listen) m.last = undefined; // ①
    for (const id of q.mates ? b.chorusHits ?? [] : []) {
      const o = seen.get(pack.find((x) => x.word.id === id)!);
      if (o) (o.wrote = true), (o.article = true), o.forms.add(flat(fullForm(WORD_BY_ID[id]))), o.forms.add(flat(WORD_BY_ID[id].de));
    }
  }
  if (!p.gear) return;
  for (const b of pack) {
    const m = seen.get(b)!, left = extrasOf(s, b, rng, '', { sound: true, written: true });
    for (const q of [left.more, left.shadow]) {
      if (!q) continue;
      met.add(q.prompt.split(' ')[0]);
      m.story.push(`${m.story.length}. ${q.prompt} | ${q.focus} → ${q.answer}`);
      check(b, q, 'attack', m, false);
      if (m.whole.has(flat(q.answer)) || m.gaps.some((x) => x.line === flat(q.answer)) || m.lines.includes(flat(q.answer))) broken.push(`2 ${q.prompt}要写的整句，这一场已经写过或者刚露过\n    ${m.story.join('\n    ')}`);
      m.story.pop();
    }
  }
}

/** A question about the word as such (not a sentence's grammar, a pair by ear or its letters shuffled). */
const mine = (q: Question): boolean => !q.gram && !q.echo && !q.scrambled;

/** What the player has seen and done after this answer. */
function note(b: Battle, q: Question, move: Move, m: Seen, ok: boolean, whole: string | undefined, said: string | undefined, called: string): void {
  const w = b.word, a = flat(q.answer);
  // (Which answers give the monster's sentence back is the screen's own rule.)
  const sentences = [q.full, q.gram?.full, q.say ? `${q.say.a} ${q.say.b}` : undefined, q.type === 'sentence' || q.write === 'order' || q.write === 'slot' ? q.answer : undefined, lineBack(b, q, ok) ? whole : undefined].filter((x): x is string => !!x);
  // 墨水风暴: its boxes stand on the page, some of them in an example sentence.
  const boxes = (q.forms ?? []).map((f) => ({ line: f.label.includes('例句') ? f.label.replace(/^.*?：/, '').replace('___', f.answer) : '', text: f.label.replace('___', f.answer) }));
  m.lines = [...sentences, ...boxes.map((x) => x.line).filter(Boolean)].map(flat);
  // A word picked from a list, or by ear, is given back with its article (die Rechnung).
  const named = q.type === 'pickDe' && mine(q) && hasArticleQuestion(w) ? flat(fullForm(w)) : '';
  // (A crit calls the monster by its name aloud.)
  m.page = [...m.lines, ...boxes.map((x) => flat(x.text)), flat(q.focus), a, flat(said), named, flat(called)].filter(Boolean).join(' ¦ ');
  m.said = whole && said?.includes('mmh') && !m.lines.includes(flat(whole)) ? { line: flat(said), full: flat(whole) } : undefined;
  m.retry = q.type === 'pickDe' && m.last?.ok === false ? m.last.face : undefined;
  const into = typedInto(q);
  m.last = { face: face(q), ok, ...(into ? { form: form(w, into) } : {}) };
  if (w.art && ['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines'].some((x) => holds(m.page, `${x} ${flat(w.de)}`))) m.article = true;
  if (auxOn(b, m.page) || (q.type === 'steady' && !!q.options?.includes('der'))) m.article = true;
  m.ear = q.type === 'pickZh' && !!q.listen;
  if (!ok) {
    m.wrong.add(face(q));
    if (!ownKind(b, q) && (q.gram || q.write === 'order')) m.lost = { face: face(q), line: flat(q.gram?.full ?? q.full), spot: spotOf(q) };
    return;
  }
  m.right.add(face(q));
  if (q.options && (q.type === 'pickZh' || q.type === 'steady')) m.heard.add(flat(q.listen ?? q.full));
  if (!q.write && !q.forms) m.gaps.push({ line: flat(q.gram?.full ?? q.full), a });
  if (q.write === 'order' || q.type === 'sentence' || (q.gram?.full && a === flat(q.gram.full))) m.whole.add(a);
  for (const f of (q.forms ?? []).slice(0, b.stormHits)) {
    const x = form(w, f.answer);
    m.forms.add(x).add(noArticle(x)).add(x.replace(/^(hat|ist) (sich )?| (sich|dich)$/g, ''));
    if (f === q.forms![0] && !b.pluralMon) m.wrote = true;
  }
  const typed = q.pool === 'colloc' || q.split || q.forms ? undefined : typedInto(q);
  if (mine(q) && typed && !b.phrase) {
    const f = form(w, typed);
    m.forms.add(f).add(noArticle(f));
    // A noun is written once it stands there with its article.
    const whole = !hasArticleQuestion(w) || f !== noArticle(f);
    if (whole && (findUse(a, w) || f === flat(fullForm(w)) || noArticle(f) === flat(w.de))) m.wrote = true;
  }
  if (b.gramDungeon && q.gram && !q.options) m.forms.add(a); // er gleicht: written in a step of the 秘境
  if (!ownKind(b, q) && !picked(move)) m.top = Math.max(m.top, step(w, q)); // ②
}

// ---- the worlds ----------------------------------------------------------------------------------------

const choose = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
const regionAt = (lv: number) => Math.max(1, Math.min(16, Math.ceil(lv / 10))) as RegionNo;
const field = (region: RegionNo): Word[] => WORDS.filter((w) => (w.region ?? 1) === region && w.family !== 'truhe' && !w.tutorial && !isPattern(w));

function world(lv: number, seed: number, region = regionAt(lv)): Play & { words: Word[]; region: RegionNo } {
  const s = newGame('S', 'student');
  Object.assign(s.flags, { prologueDone: true, firstPackDone: true });
  s.level = lv;
  s.region = region;
  s.hp = 1e6;
  // A grammar whose rule was never shown comes before all others: half of the worlds know them all, so any one may come.
  if (seed % 2) for (const sys of GRAM_SYSTEMS) markBoard(s, sys);
  return { s, rng: makeRng(seed + SEED), words: field(region), region };
}

/** Half an hour later, at the same level. */
function rest(p: ReturnType<typeof world>, b: Battle, lv: number): void {
  if (b.outcome === 'win' && !b.phrase) applyWin(p.s, b, p.rng);
  Object.assign(p.s, { level: lv, region: p.region, hp: 1e6 });
  p.s.timeOffset = (p.s.timeOffset ?? 0) + 30 * 60000;
}

type Past = 'learning' | 'due' | 'guiming' | 'pend' | 'recheck' | 'relapsed' | 'placed';

function known(s: GameState, w: Word, past: Past, rng: Rng): void {
  const t = Date.now() + (s.timeOffset ?? 0);
  const base = { firstSeen: t - 40 * DAY, lastSeen: t - DAY, relapse: 0, correct: 2 + Math.floor(rng() * 3), wrong: 0, read: 1, write: 1 };
  const stage = (1 + Math.floor(rng() * 2)) as 1 | 2;
  s.words[w.id] =
    past === 'learning' ? { ...base, stage, due: t + 9 * DAY }
    : past === 'due' ? { ...base, stage, due: t - 1000 }
    : past === 'guiming' ? { ...base, stage: 3, due: t + 9 * DAY }
    : past === 'pend' ? { ...base, stage: 2, due: t - 1000, pend: t - 2 * DAY }
    : past === 'recheck' ? { ...base, stage: 3, due: t - 1000, retired: t - 40 * DAY }
    : past === 'relapsed' ? { ...base, stage: 2, due: t - 1000, lapsed: true }
    : { ...base, stage: 3, due: t + 9 * DAY, placed: t - DAY, correct: 0, read: 0, write: 0 };
}

/** The half sentence some monsters shout first, as the controller gives it. */
function withSaying(p: Play, b: Battle): Battle {
  if (b.verify || b.pluralMon || b.letterMon) return b;
  const say = rollSaying(p.s, b, p.rng);
  if (say) {
    b.saying = say;
    if (b.intent.kind !== 'charge' && b.intent.kind !== 'flee') b.intent = { ...b.intent, ...shoutLine(say), caseArt: undefined };
  }
  return b;
}

/** Runs the fights and expects every rule kept; the first few broken ones are printed whole. First with the plain attack
 *  alone, then half as many with 铭刻, 低语, skills, finishers and 齐鸣 in between. */
function kept(run: () => void): void {
  broken.length = 0;
  for (freely of [false, true]) run();
  freely = false;
  expect(broken.length, `\n${broken.slice(0, 4).join('\n\n')}\n`).toBe(0);
}
const times = (n: number, f: (i: number) => void): void => {
  for (let i = 0; i < Math.ceil((n * SCALE) / (freely ? 2 : 1)); i++) f(i);
};

const STAGES = [1, 3, 5, 7, 9, 12, 14, 17, 22, 25, 31, 35, 45, 60, 85, 100, 130, 165];

describe('一场里的出题顺序：四条规矩', () => {
  // The game loads these after its first screen.
  // A busy machine takes more than the default 10 s to read all the articles.
  beforeAll(() => Promise.all([loadPassages(), loadArticlesB1(), loadArticlesB2(), loadArticlesC1()]), 120_000);

  for (const lv of STAGES)
    it(`${lv} 级：没见过的词，连着三场`, () =>
      kept(() => {
        const p = world(lv, lv);
        times(16, () => {
          const w = choose(p.rng, p.words);
          delete p.s.words[w.id];
          for (let n = 1; n <= 3; n++) {
            const b = withSaying(p, startBattle(p.s, w, p.rng));
            fight(p, [b], `第 ${n} 场`);
            rest(p, b, lv);
          }
        });
      }));

  for (const lv of [7, 12, 17, 25, 35, 60, 100, 165])
    it(`${lv} 级：见过的词，各种复习状态`, () =>
      kept(() => {
        const p = world(lv, lv + 1);
        const past: Past[] = ['learning', 'due', 'guiming', 'pend', 'recheck', 'relapsed', 'placed'];
        times(35, (i) => {
          const w = choose(p.rng, p.words);
          known(p.s, w, past[i % past.length], p.rng);
          fight(p, [withSaying(p, startBattle(p.s, w, p.rng, { c1: lv > 160 && i % 2 === 0 }))], past[i % past.length]);
        });
      }));

  for (const lv of [7, 12, 17, 25, 35, 60, 100, 130, 165])
    it(`${lv} 级：自己选招式`, () =>
      kept(() => {
        const p = { ...world(lv, lv + 2), moves: true };
        times(12, () => {
          const w = choose(p.rng, p.words);
          delete p.s.words[w.id];
          for (let n = 1; n <= 3; n++) {
            const b = withSaying(p, startBattle(p.s, w, p.rng));
            fight(p, [b], `第 ${n} 场`);
            rest(p, b, lv);
          }
        });
      }));

  for (const lv of [7, 14, 45, 130, 165])
    it(`${lv} 级：接句怪的下半句答错`, () =>
      kept(() => {
        const p = { ...world(lv, lv + 11), missSaying: true };
        for (let n = 0; n < 40 * SCALE; ) {
          const w = choose(p.rng, p.words);
          known(p.s, w, p.rng() < 0.5 ? 'learning' : 'due', p.rng);
          const b = withSaying(p, startBattle(p.s, w, p.rng));
          if (!b.saying) continue;
          fight(p, [b], '接句怪');
          rest(p, b, lv);
          n++;
        }
      }));

  for (const lv of [7, 14, 22, 35, 60, 100, 165])
    it(`${lv} 级：武器带着「只听」「追写」「影读」`, () =>
      kept(() => {
        const p = { ...world(lv, lv + 13), gear: true };
        const past: Past[] = ['learning', 'due', 'guiming', 'pend', 'recheck', 'relapsed'];
        times(40, (i) => {
          for (const [slot, id] of [['pen', 'ear'], ['dict', 'more'], ['amulet', 'shadow']] as const) p.s.equipped[slot] = { ...makeItem(p.rng, lv, 'purple', slot), affixes: [], lines: [], fx: { id, lv: 1 } };
          const w = choose(p.rng, p.words);
          if (i % 4 === 3) delete p.s.words[w.id];
          else known(p.s, w, past[i % past.length], p.rng);
          const b = withSaying(p, startBattle(p.s, w, p.rng));
          fight(p, [b], '只听、追写、影读');
          rest(p, b, lv);
        });
      }));

  for (const lv of [7, 14, 22, 35, 60, 75, 100, 165])
    it(`${lv} 级：隔空点名叫来的怪`, () =>
      kept(() => {
        const p = { ...world(lv, lv + 17), gear: true };
        const past: Past[] = ['learning', 'due', 'guiming', 'pend', 'recheck', 'relapsed', 'placed'];
        times(42, (i) => {
          p.s.equipped.amulet = { ...makeItem(p.rng, lv, 'purple', 'amulet'), affixes: [], lines: [], fx: { id: 'call', lv: 1 } };
          const w = choose(p.rng, p.words.filter((x) => !isPattern(x)));
          known(p.s, w, past[i % past.length], p.rng);
          const b = withSaying(p, startBattle(p.s, w, p.rng, { called: fullForm(w), c1: lv > 160 && i % 2 === 0 }));
          fight(p, [b], '隔空点名');
          expect(b.called, w.de).toBeUndefined();
          rest(p, b, lv);
        });
      }));

  for (const lv of [7, 14, 45])
    it(`${lv} 级：挑战怪`, () =>
      kept(() => {
        const p = world(lv, lv + 3);
        times(30, () => {
          const w = choose(p.rng, p.words);
          delete p.s.words[w.id];
          const b = startBattle(p.s, w, p.rng, { challenge: true });
          fight(p, [b], '挑战怪');
          rest(p, b, lv);
        });
      }));

  for (const lv of [3, 7, 14, 45])
    it(`${lv} 级：句型怪`, () =>
      kept(() => {
        const p = world(lv, lv + 4);
        const lines = WORDS.filter((w) => isPattern(w));
        times(12, () => {
          const w = choose(p.rng, lines);
          delete p.s.words[w.id];
          for (let n = 1; n <= 4; n++) {
            const b = startBattle(p.s, w, p.rng);
            fight(p, [b], `句型第 ${n} 场`);
            rest(p, b, lv);
          }
        });
      }));

  for (const lv of [3, 7, 25])
    it(`${lv} 级：残句`, () =>
      kept(() => {
        const p = world(lv, lv + 5);
        times(25, () => fight(p, [startPhraseBattle(p.s, choose(p.rng, phraseCards()).id, p.rng, 'echogasse')], '残句'));
      }));

  for (const lv of [9, 14, 25, 45, 100])
    it(`${lv} 级：精英三段，各种规则`, () =>
      kept(() => {
        const p = world(lv, lv + 6);
        const recent: EliteRule[] = [];
        times(30, () => {
          const three = quietOnes([0, 1, 2, 3, 4].map(() => choose(p.rng, p.words)), 3);
          for (const w of three) if (p.rng() < 0.6) known(p.s, w, 'due', p.rng);
          const r = assignRule(lv, three, p.rng, false, recent);
          if (r.rule) recent.push(r.rule), recent.splice(0, recent.length - 2);
          r.words.forEach((w, seg) => {
            const b = startBattle(p.s, w, p.rng, { elite: true });
            b.elite = { scene: 'x', words: r.words.map((x) => x.id), seg, review: false, rule: r.rule };
            fight(p, [b], '精英');
            rest(p, b, lv);
          });
        });
      }));

  for (const lv of [12, 17, 35, 60])
    for (const moves of [false, true])
      it(`${lv} 级：群怪${moves ? '，用齐鸣和招式' : ''}`, () =>
        kept(() => {
          const p = { ...world(lv, lv + 7), moves };
          const nouns = p.words.filter((w) => w.art);
          times(12, () => {
            const ws = new Set<Word>();
            while (ws.size < (lv < 13 ? 2 : lv < 80 ? 3 : 4)) {
              const w = choose(p.rng, nouns);
              if (![...ws].some((x) => sayEachOther(x, w))) ws.add(w);
            }
            const pack = [...ws].map((w) => {
              if (p.rng() < 0.5) known(p.s, w, 'due', p.rng);
              else delete p.s.words[w.id];
              const b = startBattle(p.s, w, p.rng);
              if (b.letterMon) (b.letterMon = undefined), (b.notice = undefined);
              return b;
            });
            linkPack(pack);
            alignPairs(p.s, pack);
            fight(p, pack, '群怪');
          });
        }));

  for (const lv of [24, 35, 45, 85])
    it(`${lv} 级：语法秘境`, () =>
      kept(() => {
        const p = world(lv, lv + 8);
        times(5, () => {
          for (const kind of ['ablaut', 'prep', 'wordfam'] as DungeonKind[]) {
            const floors = floorsOf(kind, p.s);
            if (!floors.length) continue;
            const f = choose(p.rng, floors);
            for (const id of floorRun(f, p.rng).slice(0, 3)) {
              const w = WORD_BY_ID[id];
              if (!w) continue;
              if (p.rng() < 0.7) known(p.s, w, 'due', p.rng);
              const b = startBattle(p.s, w, p.rng, { plain: true });
              toDungeon(b, kind, f.id === 'fam' ? '' : f.id);
              b.directOffer = false;
              b.monster.hp = b.monster.maxHp = monsterStats(p.s.level, b.stage, b.kind, b.overdue).hp;
              fight(p, [b], `秘境 ${kind} ${f.id}`);
              rest(p, b, lv);
            }
          }
        });
      }));

  // The kinds that come by chance: words are drawn until one turns up.
  const RARE: Array<[string, number, (b: Battle) => unknown, RegionNo?]> = [
    ['复数怪', 12, (b) => b.pluralMon],
    ['复数怪', 60, (b) => b.pluralMon],
    ['告示和信', 17, (b) => b.letterMon],
    ['告示和信', 60, (b) => b.letterMon],
    ['文章怪', 90, (b) => b.notice && !b.letterMon],
    ['带文章的新词', 125, (b) => b.artCtx, 13],
    ['完成时怪', 25, (b) => b.perfekt, 3],
    ['听段怪', 45, (b) => b.listenMon === 'passage'],
    ['盲听怪', 100, (b) => b.listenMon === 'blind'],
    ['镜像怪', 45, (b) => b.mirror],
    ['结构魔', 100, (b) => b.structMon],
    ['发音怪', 100, (b) => b.pronMon],
    // Its kinds open one after the other: 放句首 13, 情态动词 17, 完成时 32, weil 36, 被动 82, 关系从句 86, 名词式 141.
    ...[14, 18, 33, 90, 150].map((lv): [string, number, (b: Battle) => unknown] => [B2_MON.rewrite.zh, lv, (b) => b.b2Mon === 'rewrite']),
    ...(Object.keys(B2_MON) as B2Mon[]).map((k): [string, number, (b: Battle) => unknown] => [B2_MON[k].zh, Math.max(45, B2_MON[k].from + 1), (b) => b.b2Mon === k]),
  ];
  for (const [zh, lv, is, region] of RARE)
    it(`${lv} 级：${zh}`, () =>
      kept(() => {
        const p = world(lv, lv + 9, region);
        const fresh = zh === '带文章的新词';
        // Two kinds that few words can be: from the whole list, not one region.
        const can = zh === '镜像怪' ? hasMirror : zh === '发音怪' ? pronMonOk : null;
        if (can) p.words = WORDS.filter((w) => (w.region ?? 1) <= p.region && w.pos !== 'phr' && can(w));
        times(12, () => {
          for (let i = 0; i < 4000; i++) {
            const w = choose(p.rng, p.words);
            if (fresh) delete p.s.words[w.id];
            else known(p.s, w, p.rng() < 0.5 ? 'learning' : 'due', p.rng);
            const b = startBattle(p.s, w, p.rng);
            if (!is(b)) continue;
            return fight(p, [b], zh);
          }
          throw new Error(`没有遇到${zh}`);
        });
      }));

  for (const lv of [9, 25, 60, 100])
    it(`${lv} 级：关掉朗读`, () =>
      kept(() => {
        const p = world(lv, lv + 10);
        p.s.settings.tts = false;
        times(12, () => {
          const w = choose(p.rng, p.words);
          delete p.s.words[w.id];
          for (let n = 1; n <= 3; n++) {
            const b = withSaying(p, startBattle(p.s, w, p.rng));
            fight(p, [b], `不朗读，第 ${n} 场`);
            rest(p, b, lv);
          }
        });
      }));

  it('上面真的打到了每一种怪和每一种精英规则', () => {
    const want = ['新词', '复数怪', '精英 1', '精英 2', '精英 3', '告示信件', '文章怪', '文章新词', '结构魔', '镜像怪', '发音怪', '回音', '听 passage', '听 blind', '接句', '完成时', '验证 pend', '验证 recheck', '复习怪', '推定会', '挑战怪', 'C1', '残句', '句型怪', '秘境 ablaut', '秘境 prep', '秘境 wordfam', '直接叫名'];
    want.push('只听', '追写', '影读', '隔空点名', ...Object.keys(B2_MON).map((k) => `B2 ${k}`), ...Object.keys(ELITE_RULES).map((k) => `精英规则 ${k}`));
    expect(want.filter((x) => !met.has(x))).toEqual([]);
  });
});

// The three questions Lucas sent on 2026-12-25.
describe('他截图里的三道题', () => {
  /** Fights of this word at this level, every answer right; `each` sees every question before it is answered. */
  const play = (id: string, lv: number, past: Past | null, each: (b: Battle, q: Question, n: number, stance: boolean) => void): void => {
    for (let seed = 1; seed <= 80; seed++) {
      const p = world(lv, seed);
      const w = WORD_BY_ID[id];
      if (past) known(p.s, w, past, p.rng);
      const b = startBattle(p.s, w, p.rng);
      if (b.letterMon || b.pluralMon) continue;
      const page = meetDue(p.s, b);
      expect(page).toBe(!past);
      if (page) meet(p.s, b);
      for (let n = 0; n < 12 && !b.outcome && !b.cutReady; n++) {
        p.s.hp = 1e6;
        if (needsPhase(b) && b.phase && !phaseRight(b)) b.phase = undefined;
        autoPhase(p.s, b);
        const q = makeQuestion(p.s, b, 'attack', p.rng);
        const stance = stanceFirst(q, b);
        each(b, q, n, stance);
        if (stance) b.phase = phaseShown(b)!;
        const r = resolveTurn(p.s, b, 'attack', q, q.answer ?? '', p.rng);
        expect(r.correct).toBe(true);
        expect(r.log.filter((l) => l.text.includes('你造成')).length).toBeLessThanOrEqual(1);
      }
      expect(b.outcome === 'win' || b.cutReady).toBe(true);
    }
  };
  it('没见过的 der Raum：看完那一页直接写，不出冠词和意思都写在屏幕上的选择题', () => {
    for (const lv of [7, 14, 25])
      play('raum', lv, null, (_b, q, n, stance) => {
        expect(stance).toBe(false);
        if (n === 0) expect([q.options, q.answer]).toEqual([undefined, expect.stringMatching(/Raum$/)]);
      });
  });
  it('der Herd：带冠词写对以后，不再问它的冠词', () => {
    for (const past of ['learning', 'due'] as Past[])
      for (const lv of [14, 25]) {
        let wrote = false;
        play('herd', lv, past, (b, q, n, stance) => {
          if (n === 0) wrote = false;
          if (wrote) expect([stance, q.options?.includes('der') ?? false]).toEqual([false, false]);
          if (/\bder Herd$|\bden Herd$|\bdem Herd$/.test(q.answer ?? '')) wrote = true;
          expect(b.word.id).toBe('herd');
        });
      }
  });
  // Found in the real game (1.0.122): the article was asked once more by the ending of the word.
  it('die Weiterbildung：写对以后，不再按词尾（-ung）选它的冠词', () => {
    for (const lv of [45, 85])
      play('weiterbildung', lv, 'learning', (_b, q) => {
        expect(q.gram?.sys).not.toBe('artSuffix');
      });
  });
  // The same: the word just written stood among the choices again, or in the sentence of the gap.
  it('desto、das Stück：写对以后，不再从选项里选它', () => {
    for (const [id, lv] of [['desto', 85], ['stueck', 45]] as Array<[string, number]>) {
      let wrote = false;
      play(id, lv, 'learning', (_b, q, n) => {
        if (n === 0) wrote = false;
        const own = flat(q.answer).split(' ').pop() === flat(WORD_BY_ID[id].de);
        if (wrote && q.options) expect(own).toBe(false);
        if (!q.options && own) wrote = true;
      });
    }
  });
  // 1.0.125: a 终结技 with a slip passes, but its page shows the sentence, and the first lock was 「Die Polizei warnt ___ Taschendieben.」.
  it('warnen，语法秘境 vor：终结技那一页上还写着这一句，先隔一题，再问它的介词', () => {
    let gaps = 0;
    for (let seed = 1; seed <= 200 && gaps < 5; seed++)
      for (const slip of [true, false]) {
        const p = world(24, seed);
        const b = startBattle(p.s, WORD_BY_ID.warnen, p.rng, { plain: true });
        toDungeon(b, 'prep', 'vor');
        b.directOffer = false;
        if (meetDue(p.s, b)) meet(p.s, b);
        const ask = (move: Move, say: (a: string) => string) => {
          p.s.hp = b.monster.hp = 1e6;
          b.cfx.res = 9;
          const q = makeQuestion(p.s, b, move, p.rng);
          return { q, r: resolveTurn(p.s, b, move, q, say(q.answer ?? ''), p.rng) };
        };
        ask('attack', (x) => x);
        const end = ask('sentence', (x) => (slip ? x.replace(/ben\.$/, 'bn.') : 'Ich weiß es nicht.'));
        if (end.q.answer !== 'Die Polizei warnt vor Taschendieben.') continue;
        expect(end.r.correct).toBe(slip);
        gaps++;
        const next = ask('attack', (x) => x).q;
        expect(next.gram?.lock).toBeUndefined();
        expect(flat(`${next.prompt} ${next.focus} ${next.listen}`).split(' ')).not.toContain('vor');
        const lock = ask('attack', (x) => x).q;
        expect([lock.gram?.lock?.i, lock.answer]).toEqual([0, 'vor']);
      }
    expect(gaps).toBeGreaterThan(1);
  });
  // 1.0.125: one of its boxes was 「Sein Argument ___ auf Tatsachen.」, the next question 「Die Geschichte beruht ___ Tatsachen.」.
  it('语法秘境：墨水风暴的格子里不写还没问的介词，格子还是两个以上', () => {
    for (const [id, prep] of [['beruhen', 'auf'], ['warnen', 'vor'], ['auswirken', 'auf']])
      for (const lv of [24, 60]) {
        const p = world(lv, 1);
        const b = startBattle(p.s, WORD_BY_ID[id], p.rng, { plain: true });
        const boxes = () => makeQuestion(p.s, b, 'skill', p.rng, 'storm').forms!.map((f) => flat(f.label.replace('___', f.answer)));
        toDungeon(b, 'prep', prep);
        expect(boxes().length).toBeGreaterThan(1);
        expect(boxes().filter((x) => x.split(' ').includes(prep))).toEqual([]);
      }
  });
  // 1.0.125: 默写 → Gute Besserung! was missed, then 「___!（早日康复！）」 with the answer still on the page.
  it('gute-besserung：默写写错以后，下一题不是只有它自己的那个空', () => {
    let missed = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const p = world(25, seed);
      known(p.s, WORD_BY_ID['gute-besserung'], 'learning', p.rng);
      const b = startBattle(p.s, WORD_BY_ID['gute-besserung'], p.rng, { plain: true });
      for (let i = 0; i < 5; i++) {
        p.s.hp = b.monster.hp = 1e6;
        const q = makeQuestion(p.s, b, 'attack', p.rng), bare = q.type === 'typed';
        resolveTurn(p.s, b, 'attack', q, 'x', p.rng);
        const next = makeQuestion(p.s, b, 'attack', p.rng);
        if (!bare) continue;
        missed++;
        expect(flat(next.full)).not.toBe('gute besserung');
      }
    }
    expect(missed).toBeGreaterThan(20);
  });
  // The sentence it shouts half of was just put in another order: its other half stands on that page.
  it('der Raum：刚给「Der Kurs findet heute in Raum drei statt.」换过语序，不再接它的下半句', () => {
    const say = { a: 'Der Kurs findet heute in', b: 'Raum drei statt.', zh: '今天的课在三号教室上。' };
    let turned = false, times = 0;
    for (const lv of [14, 25])
      play('raum', lv, 'learning', (b, q, n) => {
        if (n === 0) {
          turned = false;
          b.saying = say;
          b.intent = { ...b.intent, ...shoutLine(say), caseArt: undefined };
        }
        if (turned) expect(q.type).not.toBe('saying');
        turned = q.gram?.sys === 'rewrite' && flat(q.focus).includes(flat(`${say.a} ${say.b}`));
        if (turned) times++;
      });
    expect(times).toBeGreaterThan(0);
  });
  // The gaps of its sentences ask siehst (Du ___ müde aus.), the person forms siehst aus, the grammar siehst … aus.
  it('aussehen：一个人称只写一次，写过 siehst 不再写 siehst aus 或 siehst … aus', () => {
    for (const lv of [9, 14, 25]) {
      let first: string[] = [];
      play('aussehen', lv, 'learning', (_b, q, n) => {
        if (n === 0) first = [];
        const form = !q.options && !q.write && q.type !== 'sentence' && q.type !== 'saying' && q.gram?.sys !== 'mein' ? flat(q.gram?.answer ?? q.answer).split(' ')[0] : '';
        if (!/^(sehe|siehst|sieht|seht|sah|sahst)$/.test(form)) return;
        expect(first).not.toContain(form);
        first.push(form);
      });
    }
  });
  it('die Kultur：同一句里已经写着 neue，不再让填 neue', () => {
    const p = world(85, 1);
    for (let i = 0; i < 60; i++) for (const { task } of gramOwn(p.s, WORD_BY_ID.kultur, p.rng)) expect(`${task.sys} ${task.answer}`).not.toBe('adj neue');
  });
  it('还没写出来的词，暴击和重听都不念它的名字；写对以后才念', () => {
    const p = world(85, 3);
    known(p.s, WORD_BY_ID.bestellung, 'due', p.rng);
    const b = startBattle(p.s, WORD_BY_ID.bestellung, p.rng);
    b.monster.hp = b.monster.maxHp = 1e6;
    expect(sayName(p.s, b)).toBe('');
    let q = makeQuestion(p.s, b, 'attack', p.rng);
    for (let i = 0; i < 12 && !b.wrote; i++) {
      if (needsPhase(b)) b.phase = phaseShown(b)!;
      resolveTurn(p.s, b, 'attack', q, q.answer ?? '', p.rng);
      if (!b.wrote) expect(sayName(p.s, b)).toBe('');
      q = makeQuestion(p.s, b, 'attack', p.rng);
    }
    expect(sayName(p.s, b)).toBe('die Bestellung');
  });
  it('fehlen：只问 es / sie，不问「ihr …（fehlen）」', () => {
    for (const past of [null, 'learning'] as Array<Past | null>)
      for (const lv of [12, 25])
        play('fehlen', lv, past, (_b, q) => {
          if (q.type === 'conj') expect(['ich', 'du', 'ihr', 'wir']).not.toContain(q.person);
        });
  });
});
