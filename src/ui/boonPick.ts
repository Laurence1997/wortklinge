// 精英三选一 (1.0.119, docs 游戏设计 六「精英三选一：这一趟的强化」): the three cards after an elite (four with 招惹 on a weapon), and
// the small chips that say what you hold (信息栏, and over your head in a fight). The pick is one key: 1 2 3 takes a boon, the
// number after the last card or Esc the gold instead. Enter and Space do nothing here, because they are what closed the
// chest a moment ago.

import { BOONS, HOLD, boonName, boonProgress, boonText, type Boon, type BoonId } from '../core/boons';
import { h } from './dom';
import { pxIcon, type PxIcon } from './pixelIcons';

/** One boon, one icon (一义一形). */
export const BOON_ICON: Record<BoonId, PxIcon> = {
  hunt: 'paw',
  carve: 'chisel',
  finish: 'curtain',
  ink: 'ink',
  hard: 'bone',
  edge: 'wave',
  guard: 'charm',
  gear: 'sack',
  lure: 'bell',
  gold: 'ingot',
  find: 'magnet',
};

export interface PickView {
  /** `out`: the one you hold that this pick would push out. */
  cards: Array<{ boon: Boon; out: Boon | null }>;
  held: Boon[];
  /** 「都不要」 pays this. */
  gold: number;
  /** 「减少动效」. */
  calm: boolean;
}

export interface PickActs {
  take: (i: number) => void;
  skip: () => void;
}

/** A key or click this soon after the cards came was meant for what stood there before. */
const GUARD = 250;
/** Esc closes the chest and its panel too, and is often pressed once more. */
const GUARD_ESC = 600;

let root: HTMLElement | null = null;

/** The cards are up: the map stands still and the keys belong to them. */
export const boonPickOpen = (): boolean => !!root;

export function openBoonPick(v: PickView, acts: PickActs): void {
  if (root) return;
  const born = performance.now();
  const cards = v.cards.map(({ boon, out }, i) =>
    h(
      'button.bn-card.panel',
      { type: 'button', style: `--i:${i}`, onclick: () => choose(i) },
      h('kbd', String(i + 1)),
      pxIcon(BOON_ICON[boon.id], 48),
      h('b.bn-name', boonName(boon)),
      // Lines break between the parts of the sentence, not inside a word.
      h('span.bn-text', ...boonText(boon).split(/(?<=，)|(?=（)/).map((x) => h('span', x))),
      h('span.bn-foot', boon.lv > 1 ? h('em', '升到二级') : out ? `换掉「${boonName(out)}」` : ''),
    ),
  );
  const none = cards.length;
  const el = h(
    `div#boon-pick${v.calm ? '.calm' : ''}`,
    { role: 'dialog', 'aria-label': '挑一个强化' },
    h(
      'div.bn-box',
      h('h2', '挑一个强化'),
      h('p.bn-note', `只在这一趟有用，回篝火休息就清空。最多带 ${HOLD} 个，再拿就换掉最早的。`),
      h(`div.bn-cards${cards.length > 3 ? '.four' : ''}`, ...cards),
      v.held.length ? h('div.bn-held', h('span', '身上：'), boonChips(v.held, { names: true })) : '',
      h('button.btn.bn-skip', { type: 'button', onclick: () => choose(none) }, h('kbd', String(none + 1)), `都不要，拿 ${v.gold} 金币`),
    ),
  );

  const choose = (i: number, guard = GUARD): void => {
    if (root !== el || performance.now() - born < guard) return;
    window.removeEventListener('keydown', onKey, true);
    // The map goes on at once; the cards only take a moment to leave.
    root = null;
    if (i < none) cards[i].classList.add('took');
    el.classList.add('gone');
    window.setTimeout(() => el.remove(), v.calm ? 0 : 220);
    if (i < none) acts.take(i);
    else acts.skip();
  };
  const onKey = (e: KeyboardEvent): void => {
    // F5, Ctrl+R and the like stay the browser's.
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.key === 'Escape') return choose(none, GUARD_ESC);
    const n = Number(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? e.key);
    if (n >= 1 && n <= none + 1) choose(n - 1);
  };

  root = el;
  (document.activeElement as HTMLElement | null)?.blur?.();
  window.addEventListener('keydown', onKey, true);
  document.body.append(el);
}

/** 叠写 (gearfx.ts): the layers you hold, and what the next miss costs with them. */
export const stackChip = (n: number, miss: number, worth: string, o: { names?: boolean } = {}): HTMLElement =>
  h('span.bn-chip.bn-stack', { title: `叠写 ${n} 层：${worth}。再答错一次，大约掉 ${Math.round(miss * 100)}% 的生命` }, pxIcon('layers'), o.names ? h('span', '叠写') : '', h('b', `${n} 层`), h('i', `错一次 −${Math.round(miss * 100)}%`));

/** What you hold, oldest first. In a fight there is only room for the icon and how far it is; the rest is on hover. */
export function boonChips(held: readonly Boon[], o: { names?: boolean } = {}): HTMLElement {
  return h(
    'span.bn-chips',
    ...held.map((b) => {
      const p = boonProgress(b);
      // 专打 needs its kind beside the icon: a paw alone does not say what it is after.
      const what = o.names ? boonName(b) : b.id === 'hunt' ? boonName(b).slice(BOONS.hunt.zh.length).trim() : '';
      return h(`span.bn-chip${b.on ? '.on' : ''}`, { title: `${boonName(b)}：${boonText(b)}`, 'data-boon': b.id }, pxIcon(BOON_ICON[b.id]), what ? h('span', what) : '', p ? h('b', p) : '');
    }),
  );
}
