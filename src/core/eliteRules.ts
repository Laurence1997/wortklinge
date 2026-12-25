// 精英 2.0 · 规则（精英词缀）(游戏设计「精英 2.0：和普通怪拉开差别」, Lucas 2026-12-09 按推荐, 1.0.79).
// Each scene elite may carry one rule. A rule only changes how its parts ask (no more HP, damage or time): the
// player reads it on the map label before walking up, so an elite asks for a different head, not a harder number.
// The pure tables live here (no combat import), so elite.ts can pick a rule and combat.ts can ask by it.

import type { Word } from './types';
import { hasArticleQuestion } from '../data/words';
import { hasGap } from './cloze';
import { slotTask } from './writing';
import { synonymsOf } from './dedef';
import { makeRng, pick, type Rng } from './rng';
import { has } from './unlocks';

export type EliteRule = 'shift' | 'echo' | 'scramble' | 'shield' | 'ask' | 'syn';

/** What the three parts ask: the word written, its forms and sentences, a sentence of your own. */
export const ELITE_PARTS = ['写', '用', '造句'];

export interface EliteRuleDef {
  zh: string;
  /** From this level the rule may come. */
  from: number;
  /** One line under the label and in the first-meeting lesson. */
  tip: string;
  /** A few words for the toast when a rhythm elite comes out. */
  short: string;
  /** Does it fit these three words, in this order (ELITE_PARTS)? */
  fits: (ws: Word[], level: number) => boolean;
}

const formable = (w: Word) => hasGap(w) && (hasArticleQuestion(w) || w.pos === 'v');
const scramblable = (w: Word) => /^[A-Za-zÄÖÜäöüß]{4,}$/.test(w.de);
/** 反问者: the 3rd word answers a 槽位造句 question (a noun with a frame such as Ich brauche …). */
const askable = (w: Word) => hasArticleQuestion(w) && !!slotTask(w, makeRng(7));

export const ELITE_RULES: Record<EliteRule, EliteRuleDef> = {
  shift: {
    zh: '变形者',
    from: 11,
    tip: '后两段每题都要按句子变形：名词按格带冠词，动词变位',
    short: '每题按句子变形',
    fits: (ws) => formable(ws[1]) && formable(ws[2]),
  },
  echo: {
    zh: '回声',
    from: 21,
    tip: '只听不看：听它喊出的句子，写出它的词，不给中文',
    short: '只听不看',
    fits: (ws) => hasGap(ws[1]) && hasGap(ws[2]),
  },
  scramble: {
    zh: '碎名',
    from: 9,
    tip: '第一段把打乱的字母拼回原词。字母摆在眼前，不算会写',
    short: '名字的字母打乱了',
    fits: (ws) => scramblable(ws[0]),
  },
  shield: {
    zh: '护盾',
    from: 9,
    tip: '每段开始带盾：冠词选对或写对，打中一下就破；选错打不进去（没写到冠词的技能只有一半伤害）',
    short: '冠词对了才破盾',
    fits: (ws) => ws.every((w) => hasArticleQuestion(w)),
  },
  ask: {
    zh: '反问者',
    from: 9,
    tip: '第三段它用德语问你，你用它的词回答一整句，冠词和格要对',
    short: '用德语回答它的问题',
    fits: (ws, level) => has(level, 'slot') && askable(ws[2]),
  },
  syn: {
    zh: '近义影',
    from: 9,
    tip: '第二段它装成近义词：看近义词和中文，写出它本人',
    short: '装成近义词',
    fits: (ws) => synonymsOf(ws[1], true).length > 0,
  },
};

export const RULE_ORDER: EliteRule[] = ['shift', 'echo', 'scramble', 'shield', 'ask', 'syn'];

/** 护盾: a hit with no stance (a skill whose answer has no article), or a stance this level does not punish yet, while the
 *  shield stands. */
export const ELITE_SHIELD_MULT = 0.5;

/** The six orders of three words; with `fixLast` (a 挑战怪 in part 3) the third stays where it is. */
function orders(ws: Word[], fixLast: boolean): Word[][] {
  const [a, b, c] = ws;
  const all = fixLast
    ? [[a, b, c], [b, a, c]]
    : [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];
  return all;
}

/** A rule for these words, reordering them when that lets a rule fit (the part that needs it gets the word that
 *  can carry it). Null rule = a plain elite (写 · 用 · 造句). The first order that fits wins, so a fitting rule moves
 *  the words as little as possible. */
export function assignRule(level: number, ws: Word[], rng: Rng, fixLast = false, recent: EliteRule[] = []): { rule: EliteRule | null; words: Word[] } {
  if (ws.length !== 3) return { rule: null, words: ws };
  const options: Array<{ rule: EliteRule; words: Word[] }> = [];
  for (const id of RULE_ORDER) {
    const def = ELITE_RULES[id];
    if (level < def.from) continue;
    const ok = orders(ws, fixLast).find((o) => def.fits(o, level));
    if (ok) options.push({ rule: id, words: ok });
  }
  if (!options.length) return { rule: null, words: ws };
  // Variety: the rules of the last two elites only when nothing else fits.
  const fresh = options.filter((o) => !recent.includes(o.rule));
  return pick(rng, fresh.length ? fresh : options);
}

/** The label on the map and in the scene panel: 「◈ 变形者」, or 「◈ 精英」 without a rule. */
export function eliteLabel(rule: EliteRule | null | undefined): string {
  return rule ? `◈ ${ELITE_RULES[rule].zh}` : '◈ 精英';
}
