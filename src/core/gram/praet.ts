// 过去式分三段 (游戏设计 十六「语法线」): war / hatte 21 级并进完成时 · 情态动词过去式 konnte/musste/wollte 33 级 ·
// 其余动词过去式 0.8（变音秘境过去式层, 81 级）. Forms come from the word list (data/past.ts); regular verbs add -te.

import { EXAMPLES, parse } from '../cloze';
import { pick, type Rng } from '../rng';
import { PERSONS, PERSON_LABEL, askable, subjectOf, type Person } from '../../data/verbs';
import { MODAL_PAST, PRAET_HABEN, PRAET_SEIN } from '../../data/grammar/a1';
import { STRONG_VERBS, type StrongVerb } from '../../data/grammar/strongVerbs';
import { pastOf, secondPast, weakPraet } from '../../data/past';
import type { Word } from '../types';
import type { GramTask } from './task';

const STRONG_BY_INF: Record<string, StrongVerb> = Object.fromEntries(STRONG_VERBS.map((v) => [v.inf, v]));
const BY_LENGTH = [...STRONG_VERBS].sort((x, y) => y.inf.length - x.inf.length);

const PREFIXES = ['be', 'ver', 'er', 'ge', 'ent', 'emp', 'zer', 'miss'];
/** What may stand in front of the base in one word: verstehen, missverstehen, unterhalten (kriechen is no k + riechen). */
const FUSED = /^(be|ver|er|ge|ent|emp|zer|miss|über|unter|durch|um|wider|hinter|voll)*$/;

/** Verbs outside the word list and the conjugation table (the rest of a split verb): the strong table, also under a prefix. */
function unlisted(inf: string): string | null {
  if (STRONG_BY_INF[inf]) return STRONG_BY_INF[inf].praet;
  for (const p of PREFIXES) if (inf.startsWith(p) && STRONG_BY_INF[inf.slice(p.length)]) return p + STRONG_BY_INF[inf.slice(p.length)].praet;
  return null;
}

/** The strong verb this one is built on, seen from its own past (verstehen: verstand → stehen, aufstehen: stand auf →
 *  stehen). vorbereiten (bereitete vor), verhängen (verhängte) and heiraten (heiratete) are built on none. */
export function strongBase(inf: string): { v: StrongVerb; prefix: string; particle: string } | null {
  const past = pastOf(inf);
  const praet = past?.praet ?? unlisted(inf);
  if (!praet) return null;
  const particle = past?.particle ?? '';
  const core = inf.slice(particle.replace(/ /g, '').length).trim();
  for (const v of BY_LENGTH) {
    if (!core.endsWith(v.inf)) continue;
    const prefix = core.slice(0, -v.inf.length);
    if (FUSED.test(prefix) && praet === prefix + v.praet) return { v, prefix, particle };
  }
  return null;
}

/** The strong-list entry for a verb that is not split: itself, or the base under a prefix (verstehen → stehen). */
export function strongOf(inf: string): { v: StrongVerb; prefix: string } | null {
  const b = strongBase(inf);
  return b && !b.particle ? { v: b.v, prefix: b.prefix } : null;
}

/** Präteritum ich/er form without the particle (kam, machte, arbeitete, stand for aufstehen). */
export function praetStem(inf: string): string {
  return pastOf(inf)?.praet ?? unlisted(inf) ?? weakPraet(inf);
}

const END: Record<Person, string> = { ich: '', du: 'st', er: '', wir: 'en', ihr: 't', sie: 'en' };

/** Person form of a Präteritum stem: kam → kamst / kamen; machte → machtest / machten; las → last (lasest also). */
export function praetForm(stem: string, p: Person): string {
  if (stem.endsWith('e')) return stem + ({ ich: '', du: 'st', er: '', wir: 'n', ihr: 't', sie: 'n' } as const)[p];
  if (p === 'du' && /(s|ß|z)$/.test(stem)) return `${stem}t`;
  if (p === 'ihr' && /(t|d)$/.test(stem)) return `${stem}et`;
  return stem + END[p];
}

/** Every right Präteritum form for a person, the one to show first, with the particle (stand auf). Also right: the
 *  second form of a few verbs (sandte / sendete) and du … -est after d, t, s, ß, z (fandest / fandst, lasest / last). */
export function praetForms(inf: string, p: Person): string[] {
  const particle = pastOf(inf)?.particle;
  const stem = praetStem(inf);
  const other = secondPast(inf)?.praet;
  const out: string[] = [];
  for (const st of other && other !== stem ? [stem, other] : [stem]) {
    out.push(praetForm(st, p));
    if (p === 'du' && /(d|t|s|ß|z)$/.test(st)) out.push(`${st}est`);
  }
  return out.map((f) => (particle ? `${f} ${particle}` : f));
}

/** Whole Präteritum form for a person, with the separable particle (stieg … ein → "stieg ein"). */
export function praetFull(inf: string, p: Person): string {
  return praetForms(inf, p)[0];
}

/** How this verb makes its past, in one line (the note under a question). */
export function pastRule(inf: string): string {
  const past = pastOf(inf);
  const er = praetFull(inf, 'er');
  const tail = past?.pp && past.aux ? `，完成时 ${past.aux.join(' / ')} ${past.pp}` : '';
  if (!past?.pp) return `${inf} 是规则动词：词干 + te → ${er}（词干以 t、d 结尾，或者像 rechnen、öffnen 那样不好念时加 -ete），ich / er 没有词尾`;
  if (!past.praet.endsWith('te')) {
    const b = strongBase(inf);
    return `${inf} 是强变化动词${b && b.v.inf !== inf ? `，跟 ${b.v.inf} 一样变` : ''}：过去式 ${er}${tail}。ich / er 没有词尾`;
  }
  if (past.praet === weakPraet(inf.slice(past.particle.replace(/ /g, '').length).trim())) return `${inf} 的过去式按规则变：${er}${tail}。ich / er 没有词尾`;
  return `${inf} 是混合变化动词：词干变了，再加 -te：过去式 ${er}${tail}。ich / er 没有词尾`;
}

function blankTask(sys: GramTask['sys'], line: string, verb: string, rule: string, prompt: string, tier: 0 | 1 | 2, wordId?: string): GramTask | null {
  const p = parse(line);
  if (!p) return null;
  return {
    sys,
    prompt: `${prompt} · ${p.zh}`,
    focus: `${p.before}___${p.after}（${verb}）`.replace(/\s+/g, ' ').trim(),
    answer: p.blank,
    tier,
    rule,
    full: `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim(),
    zh: p.zh,
    wordId,
  };
}

/** war / hatte (21 级): on the sein / haben monsters. Germans say «Ich war krank», not «Ich bin krank gewesen». */
export function praetSeinTask(w: Word, rng: Rng): GramTask | null {
  if (w.de !== 'sein' && w.de !== 'haben') return null;
  const rows = w.de === 'sein' ? PRAET_SEIN : PRAET_HABEN;
  return blankTask(
    'praetSein',
    pick(rng, rows),
    `${w.de}，过去式`,
    w.de === 'sein' ? 'sein 的过去式：war, warst, war, waren, wart, waren（说过去的状态多用 war，不用 ist gewesen）' : 'haben 的过去式：hatte, hattest, hatte, hatten, hattet, hatten',
    '过去式：填 war / hatte 的形式',
    1,
    w.id,
  );
}

const MODAL_RE = new RegExp(`(^|\\s)(${Object.keys(MODAL_PAST).join('|')})(?=\\s)`, 'i');

/** 情态动词过去式 (33 级): this verb's modal sentence moved to yesterday (Ich muss Brot kaufen → Ich ___ gestern …). */
export function praetModalTask(w: Word, rng: Rng): GramTask | null {
  if (w.pos !== 'v') return null;
  const cands: Array<{ before: string; modal: string; rest: string; zh: string }> = [];
  for (const line of EXAMPLES[w.id] ?? []) {
    const p = parse(line);
    if (!p || p.blank !== w.de) continue;
    const m = MODAL_RE.exec(p.before);
    if (!m) continue;
    const modal = m[2];
    const head = p.before.slice(0, m.index + m[1].length);
    const rest = p.before.slice(m.index + m[0].length).trim();
    // 1.0.50 (语法体检 2026-12-04): no «gestern» slipped in any more. Put after the modal it broke the word order in about
    // a third of the sentences (Auf dich konnte gestern ich …); the prompt says the sentence is now in the past instead.
    cands.push({ before: head, modal, rest: `${rest} ${p.blank}${p.after}`, zh: p.zh });
  }
  if (!cands.length) return null;
  const c = pick(rng, cands);
  const ans = MODAL_PAST[c.modal.toLowerCase()];
  const cap = (s: string) => (c.before.trim() === '' ? s[0].toUpperCase() + s.slice(1) : s);
  const full = `${c.before}${cap(ans)} ${c.rest}`.replace(/\s+/g, ' ').trim();
  return {
    sys: 'praetModal',
    prompt: `情态动词过去式：把这句改成过去（以前的事），填情态动词的过去式 · ${c.zh}`,
    focus: `${c.before}___ ${c.rest}（${c.modal.toLowerCase()}）`.replace(/\s+/g, ' ').trim(),
    answer: cap(ans),
    tier: 1,
    rule: '情态动词过去式去掉变音、加 -te：können → konnte，müssen → musste，wollen → wollte（möchte 的过去用 wollte）',
    full,
    zh: c.zh,
    wordId: w.id,
  };
}

/** 其余动词过去式 (81 级): write the Präteritum of this verb monster (er kam, wir machten). */
export function praetTask(w: Word, rng: Rng): GramTask | null {
  if (w.pos !== 'v' || w.de === 'sein' || w.de === 'haben') return null;
  const p = pick(rng, askable(w.de, ['ich', 'er', 'er', 'wir', 'du', 'sie']));
  const [ans, ...alts] = praetForms(w.de, p);
  return {
    sys: 'praet',
    prompt: `过去式（Präteritum）：写出 ${PERSON_LABEL[p]} 的形式（${w.de}）`,
    focus: `${subjectOf(w.de, p)} ___ (${w.de}, 过去式)`,
    answer: ans,
    alts: alts.length ? alts : undefined,
    tier: 1,
    rule: pastRule(w.de),
    wordId: w.id,
  };
}

export { PERSONS };
