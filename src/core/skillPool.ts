// 技能池 (游戏设计 十, Lucas 2026-11-25): one shared pool, no classes, no sentence skills. Every skill asks a layer of
// the target monster's own word that the plain attack doesn't. Skills cost nothing and run on cooldowns (turns).
// Slots: 2 at 10, 3 at 30, 4 at 61. At 10 Greta gives 墨水风暴 and 稳住; later skills come with the level
// (each zone's mentor hands them over).

import type { GameState } from './state';
import type { Word } from './types';
import { normalize, reflForm } from './grading';
import { COMPOUNDS } from '../data/compounds';
import { CONJ } from '../data/verbs';
import { PREP_VERBS } from '../data/grammar/prepVerbs';

export type PoolId = 'storm' | 'steady' | 'split' | 'colloc' | 'seal' | 'dictate' | 'saying' | 'slang';
/** 短句 / 俚语 (瘦身 2026-11-25): shouted in the charm row, no cooldown, once a fight; they only take a slot. */
export const SHOUT_IDS: PoolId[] = ['saying', 'slang'];

export interface PoolSkill {
  id: PoolId;
  zh: string;
  /** Level it is handed over. */
  lv: number;
  cd: number;
  /** What it asks (Chinese, short). */
  asks: string;
  effect: string;
}

export const POOL: Record<PoolId, PoolSkill> = {
  storm: { id: 'storm', zh: '墨水风暴', lv: 10, cd: 4, asks: '连写这个词的 2–3 种变形', effect: '每写对一种 +50% 伤害；全对算会写，能当归名一击' },
  steady: { id: 'steady', zh: '稳住', lv: 10, cd: 5, asks: '一道简单题：选冠词，或者听一句话选意思', effect: '答对：接下来 2 次答错不扣血、不断连击；答错只保 1 次。不造成伤害' },
  split: { id: 'split', zh: '拆词', lv: 15, cd: 5, asks: '复合词写出两部分（Haus + Tür），可分动词用 ich 拆开说（Ich rufe an）', effect: '破甲 3 下（同难题）。拆不开的词不能放' },
  colloc: { id: 'colloc', zh: '搭配', lv: 41, cd: 4, asks: '这个词的固定搭配（warten auf）', effect: '伤害 ×1.6，写对算「会用」。没有搭配的词不能放' },
  seal: { id: 'seal', zh: '格之封印', lv: 61, cd: 6, asks: '把这个词放进要变格或变位的短句', effect: '伤害 ×1.4，写对破甲 3 下（同难题）；对精英和首领怪也有效' },
  dictate: { id: 'dictate', zh: '听写', lv: 81, cd: 4, asks: '听它喊出例句，打出被挖掉的词，不给中文', effect: '伤害 ×1.3' },
  saying: { id: 'saying', zh: '短句', lv: 3, cd: 0, asks: '打出这场抽到的那张短句卡的整句', effect: '每场喊一次，效果看卡（每场从收到的卡里轮换）；33 级起不占回合' },
  slang: { id: 'slang', zh: '俚语', lv: 50, cd: 0, asks: '在对的场合打出带上的那条俚语', effect: '每场喊一次，场合对才生效，用错有反噬（图鉴里选）；不占回合' },
};

export const POOL_ORDER: PoolId[] = ['storm', 'steady', 'split', 'colloc', 'seal', 'dictate', 'saying', 'slang'];
export const SLOTS: Array<[number, number]> = [[61, 4], [30, 3], [10, 2]];
export const POOL_FROM = 10;
export const SPLIT_BREAK = true;
export const MULT: Partial<Record<PoolId, number>> = { colloc: 1.6, dictate: 1.3, seal: 1.4 };

export function slotCount(level: number): number {
  for (const [lv, n] of SLOTS) if (level >= lv) return n;
  return 0;
}

/** Skills you own: everything handed over by your level (the pool opens at 10, after the region-1 boss). */
export function owned(s: Pick<GameState, 'level' | 'pool'> & Partial<Pick<GameState, 'sayings' | 'slang'>>): PoolId[] {
  if (s.level < POOL_FROM) return [];
  return POOL_ORDER.filter((id) => {
    if (id === 'saying') return s.level >= POOL.saying.lv && Object.values(s.sayings ?? {}).some(Boolean);
    if (id === 'slang') return s.level >= POOL.slang.lv && Object.values(s.slang ?? {}).some(Boolean);
    return s.level >= POOL[id].lv || s.pool?.includes(id);
  });
}

/** Cooldown skills carried (the 「技能」 move); 短句 / 俚语 are shouted from their own row. */
export function combatSkills(s: Pick<GameState, 'level' | 'pool' | 'loadout'> & Partial<Pick<GameState, 'sayings' | 'slang'>>): PoolId[] {
  return loadout(s).filter((id) => !SHOUT_IDS.includes(id));
}

/** Is 「短句」 / 「俚语」 carried? Before the slots open (10), 「短句」 comes free. */
export function carriesShout(s: Pick<GameState, 'level' | 'pool' | 'loadout'> & Partial<Pick<GameState, 'sayings' | 'slang'>>): { saying: boolean; slang: boolean } {
  if (s.level < POOL_FROM) return { saying: s.level >= POOL.saying.lv, slang: false };
  const lo = loadout(s);
  return { saying: lo.includes('saying'), slang: lo.includes('slang') };
}

/** Skills taken into battle: the player's pick (only owned ones, up to the slots), else the first owned ones. */
export function loadout(s: Pick<GameState, 'level' | 'pool' | 'loadout'> & Partial<Pick<GameState, 'sayings' | 'slang'>>): PoolId[] {
  const own = owned(s);
  const n = slotCount(s.level);
  const pick = (s.loadout ?? []).filter((id): id is PoolId => own.includes(id as PoolId));
  const out = [...new Set(pick)].slice(0, n);
  for (const id of own) if (out.length < n && !out.includes(id) && !(s.loadout && s.loadout.length)) out.push(id);
  return out;
}

/** Put a skill in or out of the bar. False when it is not owned or the bar is full. */
export function toggleLoadout(s: GameState, id: PoolId): boolean {
  const cur = loadout(s);
  if (cur.includes(id)) {
    s.loadout = cur.filter((x) => x !== id);
    return true;
  }
  if (!owned(s).includes(id) || cur.length >= slotCount(s.level)) return false;
  s.loadout = [...cur, id];
  return true;
}

/** Skills that become owned exactly at this level (for the level-up banner). */
export function newAt(level: number): PoolId[] {
  return POOL_ORDER.filter((id) => POOL[id].lv === level);
}

// ---- 拆词 ------------------------------------------------------------------------------------------

const bare = (w: Word) => w.de.replace(/^(der|die|das|sich) /i, '');

/** Separable verbs only a thing or an event can do: cut with es (Es findet statt), nobody says 「Ich finde statt」. */
const WITH_ES = new Set([
  'abhängen', 'ablaufen', 'anfallen', 'anfühlen', 'aufgehen', 'aufkommen', 'aufweisen', 'ausbreiten', 'ausfallen', 'auslaufen',
  'ausreichen', 'aussterben', 'auswirken', 'bevorstehen', 'einfallen', 'herausstellen', 'kaputtgehen', 'nachlassen', 'schiefgehen',
  'stattfinden', 'untergehen', 'vorkommen', 'vorliegen', 'wehtun', 'zustehen', 'zutreffen',
]);

export interface SplitTask {
  kind: 'compound' | 'separable';
  /** The whole answer: "Haupt + Bahnhof", or the short sentence with the verb split ("Ich rufe an"). */
  answer: string;
  /** Compound: what may stand in front of the + (the shown form first) and the part behind it. */
  fronts?: string[];
  back?: string;
  /** Separable verbs that never go without it: mich / mir / sich. */
  sich?: string;
  prompt: string;
}

/** How this word splits, or null (拆词 can't target it). Nouns: the hand-checked table (data/compounds.ts). Verbs: the
 *  conjugation table, where a separable one is two words (rufe an) and antworten is one. Derived words (Bäckerei → backen)
 *  are not asked yet. */
export function splitOf(w: Word): SplitTask | null {
  const b = bare(w);
  if (w.pos === 'v') {
    const es = WITH_ES.has(b);
    const [verb, ...rest] = CONJ[b]?.forms[es ? 'er' : 'ich'].split(' ') ?? [];
    const pre = rest.join(' '); // wieder her
    if (!pre) return null;
    const who = es ? 'Es' : 'Ich';
    const sich = !w.refl?.startsWith('sich') ? undefined : es ? 'sich' : w.refl.endsWith('|Dat') ? 'mir' : 'mich';
    return {
      kind: 'separable', sich, answer: [who, verb, sich, pre].filter(Boolean).join(' '),
      prompt: `拆词：用 ${who.toLowerCase()} 说「${w.zh}」，把 ${reflForm(w)} 拆开（${who} … ${pre}）`,
    };
  }
  const c = w.art ? COMPOUNDS[b] : undefined;
  return c ? { kind: 'compound', ...c, answer: `${c.fronts[0]} + ${c.back}`, prompt: `拆词：${w.art} ${b} 由哪两部分组成？写成「前 + 后」` } : null;
}

export function gradeSplit(t: SplitTask, input: string): boolean {
  const bits = normalize(input).split(/[^a-z0-9]+/).filter(Boolean);
  if (t.kind === 'separable') {
    const want = normalize(t.answer).split(' ');
    return bits.length > 2 && bits[0] === want[0] && bits[1] === want[1] && bits[bits.length - 1] === want[want.length - 1];
  }
  // «das Haus + die Tür» is no mistake, and «Haupt + Bahn + Hof» is the same cut made finer.
  const own = bits.filter((x) => !/^(der|die|das)$/.test(x));
  const fronts = (t.fronts ?? []).map(normalize);
  return own.some((_, i) => i > 0 && fronts.includes(own.slice(0, i).join('')) && own.slice(i).join('') === normalize(t.back ?? ''));
}

// ---- 搭配 ------------------------------------------------------------------------------------------

/** A fixed pairing of this word: verb + preposition from the 动介 table. Null when there is none. */
export function collocOf(w: Word): { prep: string; zh: string; caseZh: string; combo: string; ex: string; exZh: string } | null {
  const b = bare(w);
  const row = PREP_VERBS.find((x) => x.fixed && x.combo.replace(/^sich /, '').split(' ')[0] === b);
  if (!row) return null;
  return { prep: row.prep, zh: row.zh, caseZh: row.kasus === 'A' ? '第四格' : row.kasus === 'D' ? '第三格' : '', combo: row.combo, ex: row.ex, exZh: row.exZh };
}

/** Can this skill target this word at all? */
export function canTarget(id: PoolId, w: Word): boolean {
  if (id === 'split') return !!splitOf(w);
  if (id === 'colloc') return !!collocOf(w);
  return true;
}
