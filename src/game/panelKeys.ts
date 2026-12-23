// 场景面板的固定字母 (界面减法版 1.0.108, Lucas 2026-12-23「678一起也做了吧」): a letter belongs to a kind of thing, not to
// a place in the list, so 「今天」 is K at every bonfire and at every level (it used to be Q at Lv 9 and X at Lv 72).

/** Kind → letter. The map's own keys (1–9, M, P, WASD) and the menu's (C I B N T J G H) are taken; 告示牌 opens the same
 *  page as the menu's 语法, so it has the same G. */
export const THING_KEY = {
  /** 篝火 */
  fire: 'F',
  /** 守火人: the review questions, or a talk when there are none */
  keeper: 'R',
  /** 考官 */
  examiner: 'Q',
  /** 商人 */
  shop: 'V',
  /** 导师, the story's people, 说服对象 */
  people: 'Z',
  /** AI 对话, 冒险者 */
  ai: 'U',
  /** 今天 */
  today: 'K',
  /** 信 */
  mail: 'L',
  /** 裂隙 */
  rift: 'X',
  /** 语法秘境 */
  gram: 'Y',
  /** 麻烦, 办事, 找地方 */
  event: 'O',
  /** a door, the road to another region */
  way: 'E',
  /** 告示牌 */
  board: 'G',
} as const;

export type ThingKind = keyof typeof THING_KEY;

/** The letter of each button in a panel: the first of a kind has it; a second one (and a thing with no kind) has none. */
export function giveKeys(kinds: ReadonlyArray<ThingKind | undefined>): string[] {
  const used = new Set<ThingKind>();
  return kinds.map((k) => {
    if (!k || used.has(k)) return '';
    used.add(k);
    return THING_KEY[k];
  });
}
