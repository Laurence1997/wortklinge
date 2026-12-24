// 语境复习的题面 (游戏设计 七「语境复习的判分分三档、提示照实写、可分动词挖两个空」, 手机复习页教学评估 2 和 3,
// Lucas 2026-12-10 按推荐): a separable verb whose prefix stands apart in the sentence gets the prefix blanked too,
// and the hint under a noun blank says what the blank really holds (with an article or not, a number, plural).

import { gendersOf, pluralsOf } from './bothRight';
import { pluralSlot, type Cloze } from './cloze';
import { CONTRACTED, DET_GENDERS, contractionBefore, detBase, sepParticle } from './formSlip';
import { normalize } from './grading';
import type { Word } from './types';
import { genderOf } from '../data/words';

/** 可分动词挖两个空: Wann {ziehst} du in deine neue Wohnung ein? → Wann ___ du in deine neue Wohnung ___?, answer
 *  「ziehst … ein」 (ziehst ein counts too). Only when the prefix stands on its own after the verb in the same clause;
 *  the last one there is the prefix (Ich steige an der Haltestelle aus → aus). Otherwise the cloze stays as it is. */
export function sepTwoBlank(w: Word, c: Cloze): Cloze {
  const part = sepParticle(w);
  if (!part) return c;
  const i = c.shown.indexOf('___');
  if (i < 0 || c.shown.indexOf('___', i + 3) >= 0) return c;
  const np = normalize(part);
  // Already joined in the blank (einziehen, eingezogen, einzuziehen) or written into it.
  if (c.answer.trim().split(/\s+/).some((t) => normalize(t).startsWith(np))) return c;
  const head = c.shown.slice(0, i + 3);
  const tail = c.shown.slice(i + 3);
  const cut = tail.search(/[,;:.!?–]/);
  const clause = cut < 0 ? tail : tail.slice(0, cut);
  const re = new RegExp(`(^|[^\\p{L}])(${part})(?=$|[^\\p{L}])`, 'giu');
  let last: RegExpExecArray | null = null;
  for (let m = re.exec(clause); m; m = re.exec(clause)) last = m;
  if (!last) return c;
  const at = last.index + last[1].length;
  const shown = head + clause.slice(0, at) + '___' + clause.slice(at + last[2].length) + (cut < 0 ? '' : tail.slice(cut));
  return { ...c, shown, answer: `${c.answer.trim()} … ${last[2]}` };
}

const NUMBER = /^(\d+([.,]\d+)?|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwanzig|dreißig|hundert|tausend|beide[n]?)$/i;
const QUANT = /^(viele[n]?|wenige[n]?|einige[n]?|mehrere[n]?|paar|manche[n]?|etliche[n]?|sämtliche[n]?)$/i;

/** Whether the noun in the blank is a plural: its plural form (Stühle, Stühlen; einen Kollegen is one, 1.0.111), or for a
 *  noun whose plural looks like the singular (Fenster), a number before it or an article that cannot be its gender (die
 *  Fenster). `shown`: the sentence with the blank. */
export function pluralInSlot(w: Word, answer: string, shown = ''): boolean {
  const t = answer.trim().split(/\s+/);
  const [before = '', after = ''] = shown.split('\n')[0].split('___');
  if (pluralsOf(w).some((pl) => pluralSlot({ ...w, pl }, { before, blank: answer, after }))) return true;
  if (!pluralsOf(w).includes(w.de) || t.length < 2 || normalize(t[t.length - 1]) !== normalize(w.de)) return false;
  const first = t[0];
  if (NUMBER.test(first) || QUANT.test(first) || /^(alle|beide)n?$/i.test(first)) return true;
  const base = detBase(normalize(first).replace(/ /g, ''));
  const g = genderOf(w);
  return !!base && !!g && g !== 'pl' && !gendersOf(w).some((x) => DET_GENDERS[base]?.includes(x)) && !!DET_GENDERS[base]?.includes('pl');
}

/** The hint line under a noun blank (提示照实写): what the blank holds and the noun's first letter as written there.
 *  「名词 · 带冠词和形容词，按句子变格 · 名词首字母 S」「名词 · 不带冠词（im = in dem，冠词已经在 im 里）· 名词首字母 K」. */
export function nounHint(w: Word, answer: string, shown = ''): string {
  const t = answer.trim().split(/\s+/);
  const noun = t[t.length - 1];
  const pre = t.slice(0, -1);
  const n0 = pre.length ? normalize(pre[0]).replace(/ /g, '') : '';
  const lower = (x: string) => /^[a-zäöüß]/.test(x);
  let what: string;
  let declines = true;
  if (!pre.length) {
    const prep = contractionBefore(shown);
    what = prep ? `不带冠词（${prep} = ${CONTRACTED[prep]}，冠词已经在 ${prep} 里）` : '不带冠词';
    declines = false;
  } else if (NUMBER.test(pre[0])) what = '带数词';
  else if (QUANT.test(pre[0]) || (/^ein$/i.test(pre[0]) && /^paar$/i.test(pre[1] ?? ''))) what = '带数量词';
  else if (/^kein/.test(n0)) what = '带 kein';
  else if (/^((m|d|s)ein|ihr|unser|eu)/.test(n0) && detBase(n0)) what = '带物主冠词（mein、dein…）';
  else if (/^(dies|jen|jed|welch|manch|solch|all)/.test(n0) && detBase(n0)) what = '带 dieser、welcher 这类词';
  else if (detBase(n0)) what = '带冠词';
  else if (lower(pre[0])) what = '不带冠词，带形容词';
  else what = '连前面的词一起写';
  const mid = pre.slice(1).filter((x) => !/^paar$/i.test(x));
  const more = mid.some((x) => NUMBER.test(x)) ? '和数词' : mid.some(lower) ? '和形容词' : '';
  if (more && what.startsWith('带')) what += /[a-z]$/.test(what) ? ` ${more}` : more;
  // A number or 「viele」 alone does not decline; an article or an adjective does.
  if ((what === '带数词' || what === '带数量词') && !more) declines = false;
  const parts = ['名词', declines && what !== '连前面的词一起写' ? `${what}，按句子变格` : what];
  if (pluralInSlot(w, answer, shown)) parts.push('复数');
  parts.push(`名词首字母 ${noun.charAt(0)}`);
  return parts.join(' · ');
}
