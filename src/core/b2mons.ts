// B2–C1 新怪种 (游戏设计 四「121–200 级」各区「新怪种或新题型」): rule-graded ones, built only on what 0.8 already has
// (grammar tasks on a word monster, the passage box, choice and typed answers).
//   转述怪 121 · 数字怪 131 · 改写题 141 · 时间线怪 161 · 三语域怪 181 · 回顾怪 191
// 改写怪 starts at 13 (改写题, Lucas 2026-12-10 选 14, ./gram/rewrite.ts): below 121 it is the only kind open and
// comes with its own small chance (RW_CFG.lowChance); its kind (时间词放句首 … 名词式) is picked per monster, among those
// its word has a sentence for (1.0.122, ./gram/ownRewrite.ts).
// Like 结构魔: the monster is still a word monster; every other attack question is its own kind, other moves only
// graze it. Chances and the share of questions are 暂定 (not in the doc).
//
// Not here: 开口表达观点 (AI), 说服段 (AI). (说谎的怪 removed, Lucas 2026-11-26.)

import { shuffle, type Rng } from './rng';
import type { GameState } from './state';
import type { Word } from './types';
import type { GramTask } from './gram/task';
import { exampleLines, LINE_GENS } from './gram/lines';
import { gramOpen } from './gram/hook';
import { finOf } from './gram/weil';
import { WORDS } from '../data/words';
import { CONJ } from '../data/verbs';
import { ownRewrites } from './gram/ownRewrite';
import { freshRwKinds, openRwKinds, RW_CFG } from './gram/rewrite';

export type B2Mon = 'report' | 'numbers' | 'rewrite' | 'timeline' | 'register' | 'review';

/** `tag`: what it asks, on its name plate. 数字怪, 时间线怪, 三语域怪 and 回顾怪 ask nothing of their own word, so the plate says so. */
export const B2_MON: Record<B2Mon, { from: number; zh: string; tag: string; log: string }> = {
  report: { from: 121, zh: '转述怪', tag: '转述它的话', log: '转述怪：它只肯被「转述」。把它说的话用第一虚拟式转述出来（Er sagt, er sei …）。' },
  numbers: { from: 131, zh: '数字怪', tag: '考读图表', log: '数字怪：它身上挂着一张图表。读懂数字，说清涨了多少、涨到多少（um / auf）。' },
  rewrite: { from: RW_CFG.from, zh: '改写怪', tag: '改写它的话', log: '改写怪：按要求把它的话改写，整句打出来才伤得了它。' },
  timeline: { from: 161, zh: '时间线怪', tag: '考排先后', log: '时间线怪：它把一段记载撕碎打乱了。按先后排好。' },
  register: { from: 181, zh: '三语域怪', tag: '考分语体', log: '三语域怪：同一件事它说三遍——口语、正式、书面。分清哪句是哪种。' },
  review: { from: 191, zh: '回顾怪', tag: '考旧词旧句式', log: '回顾怪：它从你走过的路上捡回了旧词和旧句式。' },
};
/** 暂定: chance that a word monster comes as one of the B2 kinds open to you; damage of other moves on it. */
export const B2_CFG = { chance: 0.2, otherMult: 0.5 };

const special = (t: Omit<GramTask, 'special'>): GramTask => ({ ...t, special: true });

// ---- 转述怪 (121): ich + 现在时 → er + 第一虚拟式 --------------------------------------------------------------
// For almost every verb the ich form of the present (ich gehe) is the K1 er form (er gehe); sein, the modals and
// wissen are the exceptions. möchte, würde, hätte … are subjunctives already and stay (1.0.110). A line in the
// Präteritum (Ich eilte nach Hause) has no such form and is left out, so is one with other first- or second-person
// words (their pronouns would change too) or with a second verb that changes (… und bin deshalb …).
const K1_OF: Record<string, string> = { bin: 'sei', kann: 'könne', muss: 'müsse', will: 'wolle', darf: 'dürfe', soll: 'solle', mag: 'möge', weiß: 'wisse' };
const K2_STAYS = new Set(['möchte', 'würde', 'hätte', 'wäre', 'könnte', 'müsste', 'dürfte']);
let ichForms: Set<string> | null = null;
/** Is this word the ich form of a verb in the present (gehe, sammle), not a past form (eilte, wollte)? */
function ichPresent(v: string): boolean {
  if (!ichForms) {
    ichForms = new Set();
    for (const c of Object.values(CONJ)) for (const f of [c.forms.ich, ...(c.alt?.ich ?? [])]) if (f) ichForms.add(f.split(' ')[0].toLowerCase());
  }
  return ichForms.has(v);
}
/** The first subjunctive of an ich form, the same word where it doesn't change, null where there is none. */
function k1Of(v: string): string | null {
  return K1_OF[v] ?? (K2_STAYS.has(v) || (v.endsWith('e') && ichPresent(v)) ? v : null);
}

export function reportTasks(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const { de, zh } of exampleLines(w)) {
    const m = /^Ich ([a-zäöüß]+)\b(.*?)([.!])?$/.exec(de);
    if (!m || /[?,;:]/.test(de)) continue;
    const verb = m[1];
    const k1 = k1Of(verb);
    if (!k1) continue;
    if (/\b(ich|mich|mir|mein\w*|wir|uns|unser\w*|du|dich|dir|dein\w*|ihr|euch|euer\w*)\b/i.test(m[2])) continue;
    const rest = m[2].trim();
    const more = / (?:und|oder|aber|denn) (.*)$/.exec(m[2]);
    if (more?.[1].split(' ').some((x) => finOf('ich', x).length && k1Of(x) !== x)) continue;
    const said = `${k1}${rest ? ` ${rest}` : ''}`;
    // Ich heiße Anna. is said by a woman.
    const [who, other] = /^Ich heiße (Anna|Lina|Maria|Lena)\b/.test(de) ? ['Sie', 'Er'] : ['Er', 'Sie'];
    const answer = `${who} sagt, ${who.toLowerCase()} ${said}.`;
    const stays = K2_STAYS.has(verb);
    out.push(
      special({
        sys: 'report',
        prompt: `转述怪：${stays ? '' : '用第一虚拟式'}转述它的话（${who} sagt, ${who.toLowerCase()} …） · ${zh}`,
        focus: `„${de}“`,
        answer,
        alts: [`${other} sagt, ${other.toLowerCase()} ${said}`, `er ${said}`, `sie ${said}`],
        tier: 2,
        rule: stays
          ? `转述别人的话：ich → er。${verb} 本来就是虚拟式（第二虚拟式），转述时不变：er ${verb}。`
          : `转述别人的话用第一虚拟式：ich → er，动词换成第一虚拟式（${verb} → ${k1}）。规则动词的 er 形式 = 词干 + e（er gehe, er habe）；sein → er sei，情态动词 kann → könne、muss → müsse。`,
        full: answer,
        zh,
        wordId: w.id,
      }),
    );
  }
  return out;
}

// ---- 数字怪 (131): 读图表，um（差多少）还是 auf（到多少） --------------------------------------------------------
interface Stat {
  de: string;
  label: string;
  unit: string;
  lo: number;
  hi: number;
  step: number;
}
const STATS: Stat[] = [
  { de: 'Die Miete', label: 'Miete', unit: 'Euro', lo: 500, hi: 1500, step: 50 },
  { de: 'Der Brotpreis', label: 'Brotpreis', unit: 'Cent', lo: 250, hi: 450, step: 10 },
  { de: 'Die Zahl der Einwohner', label: 'Einwohner', unit: '', lo: 10000, hi: 90000, step: 1000 },
  { de: 'Die Zahl der Fahrgäste', label: 'Fahrgäste pro Tag', unit: '', lo: 2000, hi: 20000, step: 500 },
  { de: 'Der Stromverbrauch', label: 'Stromverbrauch', unit: 'Kilowattstunden', lo: 2000, hi: 5000, step: 100 },
  { de: 'Die Temperatur', label: 'Temperatur', unit: 'Grad', lo: 5, hi: 30, step: 1 },
];
const num = (n: number) => n.toLocaleString('de-DE');
const withUnit = (n: number, u: string) => (u ? `${num(n)} ${u}` : num(n));

export function numbersTask(rng: Rng): GramTask {
  const st = STATS[Math.floor(rng() * STATS.length)];
  const steps = Math.floor((st.hi - st.lo) / st.step);
  const pick = () => st.lo + Math.floor(rng() * (steps + 1)) * st.step;
  const a = pick();
  let b = pick();
  // The difference must differ from both values, or "um" and "auf" would both be right.
  while (b === a || Math.abs(b - a) === b || Math.abs(b - a) === a) b = pick();
  const up = b > a;
  const d = Math.abs(b - a);
  const verb = up ? 'gestiegen' : 'gesunken';
  const other = up ? 'gesunken' : 'gestiegen';
  const year = 2018 + Math.floor(rng() * 6);
  const askUm = rng() < 0.5;
  const answer = askUm ? `${st.de} ist um ${withUnit(d, st.unit)} ${verb}.` : `${st.de} ist von ${withUnit(a, st.unit)} auf ${withUnit(b, st.unit)} ${verb}.`;
  const options = askUm
    ? [answer, `${st.de} ist auf ${withUnit(d, st.unit)} ${verb}.`, `${st.de} ist um ${withUnit(d, st.unit)} ${other}.`]
    : [answer, `${st.de} ist von ${withUnit(a, st.unit)} um ${withUnit(b, st.unit)} ${verb}.`, `${st.de} ist von ${withUnit(a, st.unit)} auf ${withUnit(b, st.unit)} ${other}.`];
  return special({
    sys: 'numbers',
    prompt: '数字怪：读图表，选说对了的一句',
    focus: st.label,
    passage: `${st.label}\n${year}: ${withUnit(a, st.unit)}\n${year + 1}: ${withUnit(b, st.unit)}`,
    answer,
    options,
    tier: 0,
    rule: 'steigen / sinken um + 差值（涨了多少）；steigen / sinken auf + 新值（涨到多少）；von + 旧值。现在完成时用 sein：ist gestiegen, ist gesunken。',
    full: answer,
  });
}

// ---- 改写怪: 改写题 (Lucas 2026-12-10 选 14) live in ./gram/rewrite.ts (13 级起, 名词式 141 级起) ------------------
export { REWRITES } from '../data/grammar/rewrites';
export { nominalTask as rewriteTask } from './gram/rewrite';

// ---- 时间线怪 (161): 排出先后 ---------------------------------------------------------------------------------
export const TIMELINES: string[][] = [
  ['Lena machte 2015 ihr Abitur.', 'Danach studierte sie drei Jahre in Leipzig.', 'Nach dem Studium fand sie eine Stelle in Hamburg.', 'Heute leitet sie dort ein kleines Team.'],
  ['Zuerst kocht man das Wasser.', 'Dann gibt man die Nudeln hinein.', 'Nach zehn Minuten gießt man das Wasser ab.', 'Zum Schluss kommt die Soße darüber.'],
  ['1961 wurde in Berlin die Mauer gebaut.', '1989 fiel die Mauer.', 'Ein Jahr später wurde Deutschland wiedervereinigt.', 'Seit 1999 arbeitet der Bundestag wieder in Berlin.'],
  ['Am Morgen kam der Brief an.', 'Ilse las ihn erst am Mittag.', 'Am Abend schrieb sie eine Antwort.', 'Am nächsten Tag brachte sie die Antwort zur Post.'],
  ['Die Bibliothek wurde im 18. Jahrhundert gegründet.', 'Im Zweiten Weltkrieg verbrannte ein Teil der Bücher.', 'Nach dem Krieg wurde das Gebäude wieder aufgebaut.', 'Seit 2010 kann man viele Bücher auch digital lesen.'],
  ['Bevor der Zug abfuhr, kaufte Jonas eine Fahrkarte.', 'Kurz nach der Abfahrt kam der Schaffner.', 'Eine Stunde später blieb der Zug plötzlich stehen.', 'Erst am späten Abend kam Jonas in München an.'],
  ['Zuerst meldet man sich beim Bürgeramt an.', 'Mit der Meldebescheinigung eröffnet man ein Bankkonto.', 'Danach kann man einen Handyvertrag abschließen.', 'Zuletzt meldet man sich beim Rundfunkbeitrag an.'],
  ['Im Januar bekam das Archiv einen neuen Leiter.', 'Im März begann das Projekt „Das perfekte Wörterbuch“.', 'Im Sommer zeigten sich die ersten Risse in den Wänden.', 'Im Herbst wurde das Archiv geschlossen.'],
];
const LETTERS = ['A', 'B', 'C', 'D'];

export function timelineTask(rng: Rng): GramTask {
  const tl = TIMELINES[Math.floor(rng() * TIMELINES.length)];
  // Shown order: a shuffle that is not already right.
  let shown = shuffle(rng, tl.map((_, i) => i));
  if (shown.every((v, i) => v === i)) shown = [shown[1], shown[0], ...shown.slice(2)];
  const letterOf = (event: number) => LETTERS[shown.indexOf(event)];
  const order = (seq: number[]) => seq.map(letterOf).join(' → ');
  const answer = order([0, 1, 2, 3]);
  const wrongs = new Set<string>();
  for (const seq of [[1, 0, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2], [3, 2, 1, 0], [2, 0, 1, 3]]) {
    const o = order(seq);
    if (o !== answer) wrongs.add(o);
  }
  const options = [answer, ...shuffle(rng, [...wrongs]).slice(0, 2)];
  return special({
    sys: 'timeline',
    prompt: '时间线怪：按发生的先后排好',
    focus: '先后顺序？',
    passage: shown.map((ev, i) => `${LETTERS[i]}  ${tl[ev]}`).join('\n'),
    answer,
    options,
    tier: 0,
    rule: '看时间词：zuerst / dann / danach / zum Schluss / zuletzt，年份和日期，nach dem …、bevor …、seit …、heute。',
    full: tl.join(' '),
  });
}

// ---- 三语域怪 (181): 口语、正式口头、书面 -----------------------------------------------------------------------
/** [umgangssprachlich, formell gesprochen, schriftlich], same meaning. */
export const REGISTERS: Array<[string, string, string, string]> = [
  ['Hast du mal ’ne Minute?', 'Hätten Sie kurz Zeit für mich?', 'Wir bitten um einen kurzen Gesprächstermin.', '有空聊一下吗'],
  ['Das Essen war echt mega.', 'Das Essen war ausgezeichnet.', 'Die Qualität der Speisen wurde als hervorragend bewertet.', '饭很好吃'],
  ['Ich krieg das nicht hin.', 'Das schaffe ich leider nicht.', 'Die Aufgabe kann nicht fristgerecht erledigt werden.', '我做不完'],
  ['Der Typ hat total Mist gebaut.', 'Der Mann hat einen großen Fehler gemacht.', 'Dem Mitarbeiter unterlief ein schwerwiegender Fehler.', '他犯了大错'],
  ['Die Miete ist voll teuer.', 'Die Miete ist ziemlich hoch.', 'Die Mietkosten liegen deutlich über dem Durchschnitt.', '房租很贵'],
  ['Kein Bock auf Arbeit heute.', 'Ich habe heute keine Lust zu arbeiten.', 'Die Arbeitsmotivation ist heute gering.', '今天不想干活'],
  ['Ruf mich mal an!', 'Rufen Sie mich bitte zurück.', 'Wir bitten um Ihren Rückruf.', '请回电'],
  ['Der Bus kommt mal wieder zu spät.', 'Der Bus hat schon wieder Verspätung.', 'Im Busverkehr kommt es erneut zu Verspätungen.', '公交又晚了'],
  ['Was kostet der Spaß?', 'Wie viel kostet das, bitte?', 'Bitte teilen Sie uns den Preis mit.', '多少钱'],
  ['Ich hau mich jetzt hin.', 'Ich gehe jetzt schlafen.', 'Die Nachtruhe beginnt um 22 Uhr.', '去睡觉'],
];
const REG_ZH = ['口语（umgangssprachlich）', '正式口头（formell gesprochen）', '书面（schriftlich）'];

export function registerTask(rng: Rng, which?: 0 | 1 | 2): GramTask {
  const r = REGISTERS[Math.floor(rng() * REGISTERS.length)];
  const k = which ?? (Math.floor(rng() * 3) as 0 | 1 | 2);
  return special({
    sys: 'register',
    prompt: `三语域怪：哪一句是${REG_ZH[k]}？ · ${r[3]}`,
    focus: REG_ZH[k],
    answer: r[k],
    options: [r[0], r[1], r[2]],
    tier: 0,
    rule: '口语：缩写、俚语、du（krieg, ’ne, mega, Bock）；正式口头：Sie、完整句子、bitte、第二虚拟式（Hätten Sie …）；书面：名词化、被动、无人称（Die Aufgabe kann nicht erledigt werden.）。',
    full: r[k],
  });
}

// ---- 回顾怪 (191): 从 1–19 区抽学过的词和句式 -------------------------------------------------------------------
export function reviewTask(s: GameState, rng: Rng, not?: string): GramTask | null {
  const met = shuffle(rng, Object.keys(s.words).filter((id) => id !== not));
  const open = shuffle(rng, (Object.keys(LINE_GENS) as Array<keyof typeof LINE_GENS>).filter((k) => gramOpen(s, k)));
  if (!open.length) return null;
  const byId = new Map(WORDS.map((w) => [w.id, w]));
  for (const id of met.slice(0, 40)) {
    const w = byId.get(id);
    if (!w) continue;
    for (const sys of open.slice(0, 6)) {
      const t = LINE_GENS[sys]!(w, rng);
      if (t) return { ...t, special: true, prompt: `回顾怪（${w.de}）：${t.prompt}` };
    }
  }
  return null;
}

// ---- rolls -----------------------------------------------------------------------------------------------------
export function b2MonOk(s: GameState, w: Word, k: B2Mon): boolean {
  if (s.level < B2_MON[k].from) return false;
  if (k === 'report') return w.pos === 'v' && reportTasks(w).length > 0;
  if (k === 'rewrite') return openRwKinds(s.level).some((x) => ownRewrites(w).has(x)); // only sentences with its word
  return true;
}

/** Which B2 kind this word monster comes as, if any. */
export function rollB2Mon(s: GameState, w: Word, rng: Rng): B2Mon | null {
  const open = (Object.keys(B2_MON) as B2Mon[]).filter((k) => b2MonOk(s, w, k));
  if (!open.length) return null;
  // 试玩 #89: in the B2 regions most monsters are new words (article packs, which carry no kind), so a kind just
  // opened would rarely show up: the first fitting monster after it opens always comes as it (flags.b2Met, optional).
  const met = String(s.flags.b2Met ?? '').split(',').filter(Boolean);
  const fresh = open.find((k) => !met.includes(k));
  // 改写题 (Lucas 2026-12-10 选 14): below 121 the 改写怪 is the only kind and comes less often; a rewrite kind opened in
  // the last 10 levels and not asked yet makes this monster a 改写怪 (each kind introduces itself, gram/rewrite.ts).
  const chance = s.level < B2_MON.report.from ? RW_CFG.lowChance : B2_CFG.chance;
  const freshRw = open.includes('rewrite') && freshRwKinds(s, ownRewrites(w)).length > 0;
  const k = fresh ?? (freshRw ? 'rewrite' : rng() < chance ? open[Math.floor(rng() * open.length)] : null);
  if (k && !met.includes(k)) s.flags.b2Met = [...met, k].join(',');
  return k;
}

/** A question of this kind. (What a 改写怪 asks: gram/ownRewrite.ts.) */
export function b2Task(s: GameState, w: Word, rng: Rng, k: Exclude<B2Mon, 'rewrite'>): GramTask | null {
  const t = b2TaskRaw(s, w, rng, k);
  return t?.options ? { ...t, options: shuffle(rng, [...t.options]) } : t;
}

function b2TaskRaw(s: GameState, w: Word, rng: Rng, k: Exclude<B2Mon, 'rewrite'>): GramTask | null {
  switch (k) {
    case 'report': {
      const ts = reportTasks(w);
      return ts.length ? ts[Math.floor(rng() * ts.length)] : null;
    }
    case 'numbers':
      return numbersTask(rng);
    case 'timeline':
      return timelineTask(rng);
    case 'register':
      return registerTask(rng);
    case 'review':
      return reviewTask(s, rng, w.id);
  }
}
