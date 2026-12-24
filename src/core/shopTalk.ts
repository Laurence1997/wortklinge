// 商店说德语 (Lucas 2026-11-27, 1.0.10): buying and selling is a plain click; saying it in German is optional and pays
// (buy 10% off, sell 10% more). The buying sentence shown grows with the player's level:
//   A1 (1–30)   Ich nehme den Stift.
//   A2 (31–80)  Ich hätte gern den Stift.
//   B1+ (81–)   Könnten Sie mir den Stift geben?
// Selling at every level: Ich möchte den Stift verkaufen.
// 1.0.115 (Lucas 2026-12-24): whatever a shop assistant would understand counts at every level (Einen Stift, bitte. · Kann
// ich den Stift haben?) and gets the 10%; a sentence of the player's own level or above gets 15%.
// Graded by fixed patterns, no AI. The noun must carry a correct accusative article (definite, indefinite or dies-);
// ae/oe/ue/ss count the same as ä/ö/ü/ß, punctuation and capitals do not matter, 「bitte」 may go anywhere.

import { normalize, type Verdict } from './grading';

export type Gender = 'm' | 'f' | 'n';
export interface ShopNoun {
  /** Noun without article, as written (Stift, Brille, Wörterbuch). */
  de: string;
  g: Gender;
  /** Article used in the model sentence: the shelf item is a definite one, a consumable an indefinite one. */
  model: 'def' | 'indef';
}

/** Off the price for any right sentence, and for one of the player's own level or above. */
export const SAY_DISCOUNT = 0.1;
export const SAY_DISCOUNT_OWN = 0.15;
export const SAY_SELL_BONUS = 0.1;

const ACC: Record<Gender, { def: string; indef: string; dies: string }> = {
  m: { def: 'den', indef: 'einen', dies: 'diesen' },
  f: { def: 'die', indef: 'eine', dies: 'diese' },
  n: { def: 'das', indef: 'ein', dies: 'dieses' },
};
const NOM: Record<Gender, string> = { m: 'der', f: 'die', n: 'das' };
const GENDER_ZH: Record<Gender, string> = { m: '阳性', f: '阴性', n: '中性' };

export interface BuyPattern {
  tier: 1 | 2 | 3;
  cefr: string;
  /** Shown to the player. */
  show: string;
  zh: string;
  build: (np: string) => string;
}

export const BUY_PATTERNS: BuyPattern[] = [
  { tier: 1, cefr: 'A1', show: 'Ich nehme + 第四格', zh: '我要……', build: (np) => `Ich nehme ${np}.` },
  { tier: 2, cefr: 'A2', show: 'Ich hätte gern + 第四格', zh: '我想要……（客气）', build: (np) => `Ich hätte gern ${np}.` },
  { tier: 3, cefr: 'B1', show: 'Könnten Sie mir + 第四格 + geben?', zh: '您能给我……吗？（更客气）', build: (np) => `Könnten Sie mir ${np} geben?` },
];

/** Every way to ask for something in a shop that counts, on the normalized sentence without 「bitte」; group 1 is the noun
 *  phrase. Tier 0: understood, but one says it another way (`tip`). */
const BUY_WAYS: Array<{ tier: 0 | 1 | 2 | 3; re: RegExp; tip?: string }> = [
  { tier: 3, re: /^(?:koennten|koennen|wuerden) sie mir (.+) (?:geben|verkaufen|bringen|zeigen)$/ },
  { tier: 3, re: /^(?:koennte|duerfte) ich (.+) (?:haben|bekommen|kaufen|nehmen)$/ },
  { tier: 2, re: /^ich haette (?:sehr )?gerne? (.+)$/ },
  { tier: 2, re: /^ich haette (.+) gerne?$/ },
  { tier: 2, re: /^(.+) haette ich gerne?$/ },
  { tier: 2, re: /^ich wuerde (?:gerne? )?(.+) (?:kaufen|nehmen|haben|bekommen)$/ },
  { tier: 2, re: /^(?:kann|darf) ich (.+) (?:haben|bekommen|kaufen|nehmen)$/ },
  { tier: 1, re: /^(?:ich nehme|dann nehme ich|ich brauche|geben sie mir|ich bekomme) (.+)$/ },
  { tier: 1, re: /^(.+) nehme ich$/ },
  { tier: 1, re: /^ich moechte (.+?)(?: kaufen| haben| nehmen)?$/ },
  { tier: 1, re: /^(.+) moechte ich(?: kaufen| haben| nehmen)?$/ },
  { tier: 0, re: /^ich will (.+?)(?: kaufen| haben)?$/, tip: 'Ich will … 听着像下命令，店里说 Ich möchte … 或 Ich hätte gern …' },
  { tier: 0, re: /^ich kaufe (.+)$/, tip: '在店里挑中了，更常说 Ich nehme …' },
];

const SELL_WAYS: RegExp[] = [
  /^ich moechte (?:ihnen )?(.+) verkaufen$/,
  /^(.+) moechte ich (?:ihnen )?verkaufen$/,
  /^ich wuerde (?:ihnen )?(?:gerne? )?(.+) verkaufen$/,
  /^ich will (?:ihnen )?(.+) verkaufen$/,
  /^ich verkaufe (?:ihnen )?(.+)$/,
  /^(?:kann|koennte|darf) ich (?:ihnen |hier )?(.+) verkaufen$/,
  /^(?:moechten|wollen|wuerden|koennten) sie (.+) kaufen$/,
  /^kaufen sie (.+)$/,
];

export const SELL_PATTERN = { show: 'Ich möchte + 第四格 + verkaufen', build: (np: string) => `Ich möchte ${np} verkaufen.` };

/** A1 up to Lv30, A2 up to Lv80, B1 from Lv81 on (B2 keeps the B1 sentence). */
export function buyTier(level: number): 1 | 2 | 3 {
  return level <= 30 ? 1 : level <= 80 ? 2 : 3;
}

export function buyPattern(level: number): BuyPattern {
  return BUY_PATTERNS[buyTier(level) - 1];
}

function modelNp(n: ShopNoun): string {
  return `${ACC[n.g][n.model]} ${n.de}`;
}

export function buyModel(level: number, n: ShopNoun): string {
  return buyPattern(level).build(modelNp(n));
}

export function sellModel(n: ShopNoun): string {
  return SELL_PATTERN.build(modelNp(n));
}

/** Normalized, without 「bitte」, a greeting or a filler in front. */
function clean(s: string): string {
  return normalize(s)
    .split(' ')
    .filter((w) => w && w !== 'bitte')
    .join(' ')
    .replace(/^(?:(?:guten tag|guten morgen|guten abend|hallo|entschuldigung|ja|gut|ok|okay|also|super) )+/, '');
}

const FILL = /^(?:gerne?|noch|auch|mal|heute|jetzt|sofort|dann|nur|lieber)$/;
const BEHIND = /^(?:da|dort|hier|mit|gerne?|mal|dann|jetzt|sofort|heute)$/;

/** What is wrong with the noun phrase; empty when nothing is. */
function npNotes(np: string, n: ShopNoun): string[] {
  const noun = normalize(n.de);
  const words = np.split(' ').filter(Boolean);
  while (words.length > 1 && FILL.test(words[0])) words.shift();
  while (words.length > 1 && BEHIND.test(words[words.length - 1])) words.pop();
  const at = words.indexOf(noun);
  if (at < 0) return [`要说出东西的名字：${NOM[n.g]} ${n.de}（第四格 ${modelNp(n)}）`];
  const [art, ...adjs] = words.slice(0, at);
  const A = ACC[n.g];
  if (at === words.length - 1 && Object.values(A).includes(art)) {
    const end = n.g === 'm' ? 'en' : n.g === 'n' && art === A.indef ? 'es' : 'e';
    const bad = adjs.find((x) => !x.endsWith(end) || x === end);
    return bad ? [`${art} 后面的形容词词尾是 -${end}`] : [];
  }
  if (!art) return [`${n.de} 前面要带冠词：${modelNp(n)}`];
  if (n.g === 'm') return [`${n.de} 是阳性（der ${n.de}），做宾语要变第四格：den / einen ${n.de}`];
  return [`${n.de} 是${GENDER_ZH[n.g]}（${NOM[n.g]} ${n.de}），第四格不变：${A.def} / ${A.indef} ${n.de}`];
}

/** `own`: said the way the player's level (or a higher one) does. */
export interface ShopVerdict extends Verdict {
  own?: boolean;
}

/** Any sentence a shop assistant would understand, with the noun phrase right. */
export function gradeShopBuy(input: string, level: number, n: ShopNoun): ShopVerdict {
  const got = clean(input);
  const pat = buyPattern(level);
  const correct = buyModel(level, n);
  const done = (tier: number, np: string, tip?: string): ShopVerdict => {
    const notes = npNotes(np, n);
    if (notes.length) return { ok: false, notes, correct };
    const own = tier >= pat.tier;
    return { ok: true, own, notes: own ? [] : [`${tip ? `${tip}。` : ''}这一级的说法是「${correct}」，用它更便宜。`], correct };
  };
  for (const w of BUY_WAYS) {
    const np = w.re.exec(got)?.[1];
    if (np) return done(w.tier, np, w.tip);
  }
  // Einen Stift, bitte.: the noun phrase on its own; without 「bitte」 it is short, but understood.
  if (got.split(' ').includes(normalize(n.de)) && /^(?:de[rmns]|die|das|eine?[nmrs]?|diese[nmrs]?|dieser) /.test(got)) {
    return /\bbitte\b/i.test(input) ? done(1, got) : done(0, got, '加上 bitte 才客气');
  }
  return { ok: false, notes: [`句型是：${pat.show}`], correct };
}

export function gradeShopSell(input: string, n: ShopNoun): Verdict {
  const got = clean(input);
  const correct = sellModel(n);
  for (const re of SELL_WAYS) {
    const np = re.exec(got)?.[1];
    if (!np) continue;
    const notes = npNotes(np, n);
    return { ok: notes.length === 0, notes, correct };
  }
  return { ok: false, notes: [`句型是：${SELL_PATTERN.show}`], correct };
}

/** The price after a right sentence; `own`: of the player's level or above. */
export function saidPrice(full: number, own = false): number {
  return Math.max(1, Math.round(full * (1 - (own ? SAY_DISCOUNT_OWN : SAY_DISCOUNT))));
}

export function saidSellPrice(full: number): number {
  return Math.max(full + 1, Math.round(full * (1 + SAY_SELL_BONUS)));
}
