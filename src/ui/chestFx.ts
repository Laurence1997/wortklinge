// 开箱动画 (0.6.x 小修; 2.0 in 1.0.117, docs 游戏设计「开箱动画」): chests only, pure presentation (rolls, rates and contents
// are decided before this plays). Wood and forgotten chests shake and open in about a second. Iron and gold leak light
// first: a column climbs from white to the best quality inside, then the lid opens and the best item comes out last.
// 橙装: the light goes out for a moment, then bursts. With a right 言灵锁 each item shows its two rolls and keeps the
// better one. Any key or click jumps to the end; the screen flash is in reds, not white. The timing is in chestPlan.ts.
// 精英宝箱 (1.0.118): the same climb. White light alone means gold and shards only; the first green says there is an item.

import { CHESTS, isEliteChest, type ChestKind, type ChestResult } from '../core/chest';
import type { Item, Quality } from '../core/types';
import { chestCanvas, runesOf } from './chestArt';
import { chestPlan, isGrand, tier } from './chestPlan';
import { icon, SLOT_TILE } from './icons';
import { h } from './dom';
import { pxIcon } from './pixelIcons';

const Q_ZH: Record<Quality, string> = { white: '普通', green: '优秀', purple: '史诗', orange: '传说', red: '套装最高档' };
const Q_COLOR: Record<Quality, string> = { white: '#e6ded4', green: '#5fdc7f', purple: '#b07cff', orange: '#ff9a3a', red: '#ff3a3a' };

export type ChestLoot = Pick<ChestResult, 'items' | 'gold' | 'shards' | 'rolls' | 'carved' | 'nextSure' | 'stone'>;

/** 「60 金币 · 10 片碎片」: what is in the chest besides items ('' = nothing). */
export const lootLine = (r: ChestLoot): string => [r.gold ? `${r.gold} 金币` : '', r.shards ? `${r.shards} 片碎片` : ''].filter(Boolean).join(' · ');
/** A 精英宝箱 without an item says so, or what the 言石 you wear got instead ('' = it has one, or this is another chest). */
export function noItemLine(kind: ChestKind, r: ChestLoot): string {
  if (!isEliteChest(kind) || r.items.length) return '';
  if (!r.carved) return r.nextSure ? '这次没有装备，下一个必有' : '这次没有装备';
  const full = r.carved.full ? `，${r.carved.full} 颗刻满了，可以免费重刻` : '';
  return `${r.carved.n} 颗言石各 +1 题${full}${r.nextSure ? '，下一个必有装备' : ''}`;
}

/** A 重铸石 on top: what it is for, so nobody takes it for a 言石. */
export const stoneRow = (): HTMLElement[] => [pxIcon('reforge'), h('b', '重铸石 ×1'), h('span.muted', '换掉装备的一条词缀，按 C 用')];

export interface ChestShow {
  kind: ChestKind;
  title: string;
  result: ChestLoot;
  /** 「减少动效」: no shaking, climbing or flashing, only the result. */
  calm: boolean;
  /** 大木箱: the same chest, drawn a size larger. */
  big?: boolean;
}

export interface ChestSfx {
  open: () => void;
  item: (q: Quality) => void;
  /** The light reached this step (0 = white). */
  rise: (step: number) => void;
}

let active: (() => void) | null = null;

/** Plays the animation in a full-screen overlay; `done` runs once it is dismissed. */
export function playChest(c: ChestShow, done: () => void, sfx: ChestSfx): void {
  active?.();
  const { items } = c.result;
  const best = items.reduce<Quality>((b, it) => (tier(it.quality) > tier(b) ? it.quality : b), 'white');
  const top = tier(best) >= tier('orange');
  const grand = isGrand(c.kind);
  const elite = isEliteChest(c.kind);
  // A better 精英宝箱 throws more sparks.
  const power = elite ? 0.75 + runesOf(c.kind) * 0.25 : 1;
  const plan = chestPlan(c.kind, items.map((it) => it.quality), c.calm);
  const scale = grand || c.big ? 5 : 4;

  const holder = h('div.cfx-holder', chestCanvas(c.kind, { open: false }, scale));
  const beam = h('div.cfx-beam');
  const sparks = h('div.cfx-sparks');
  const word = h('div.cfx-word', Q_ZH[best]);
  const scene = h(`div.cfx-scene.${grand ? 'grand' : 'small-chest'}`, h('div.cfx-rays'), beam, h('div.cfx-floor'), h('div.cfx-glow'), holder, sparks, word);
  const list = h('div.cfx-items');
  // The rows are reserved from the start, so the chest does not move up as they arrive.
  const loot = lootLine(c.result);
  const none = noItemLine(c.kind, c.result);
  const { stone } = c.result;
  const rows = items.length + (loot ? 1 : 0) + (none ? 1 : 0) + (stone ? 1 : 0);
  list.style.minHeight = `${Math.max(1, rows) * 42 - 6}px`;
  const hint = h('div.cfx-hint', '任意键跳过');
  const panel = h('div.cfx-panel', h('div.cfx-title', c.title), scene, list, hint);
  const flash = h('div.cfx-flash');
  const root = h(`div#chest-fx${c.calm ? '.calm' : ''}`, flash, panel);
  document.body.append(root);
  // The result panel behind stays hidden until the end, or it would give the contents away.
  document.body.classList.add('chest-playing');

  const timers: number[] = [];
  const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
  let finished = false;
  let opened = false;
  const shown = new Set<number>();
  const light = (q: Quality) => scene.style.setProperty('--q', Q_COLOR[q]);
  const restart = (el: HTMLElement, cls: string) => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  const spark = (count: number, far: number, color = '') => {
    const n = Math.round(count * power);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.1 + (0.8 * (i + Math.random())) / n);
      const d = far * (0.55 + Math.random() * 0.45);
      const s = h('i', { style: `--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;animation-delay:${Math.round(Math.random() * 90)}ms${color && `;background:${color}`}` });
      s.addEventListener('animationend', () => s.remove());
      sparks.append(s);
    }
  };

  const card = (it: Item, i: number, animate: boolean) => {
    const rolls = c.result.rolls[i] ?? [it.quality];
    const row = h(`div.cfx-item.q-${it.quality}${animate ? '.pop' : ''}`);
    // 保底 can lift an item above both of its rolls: then the rolls would contradict it, so they are left out.
    if (rolls.length > 1 && rolls.includes(it.quality)) {
      // 言灵锁 written right: both rolls side by side, the better one stays lit.
      const keep = tier(rolls[1]) > tier(rolls[0]) ? 1 : 0;
      const pair = h('div.cfx-pair');
      rolls.forEach((q, k) => pair.append(h(`span.cfx-roll${k === keep ? '.keep' : '.drop'}${animate ? '.flip' : ''}`, { style: `--q:${Q_COLOR[q]};animation-delay:${k * 160}ms` }, Q_ZH[q])));
      row.append(pair);
    }
    row.append(icon(SLOT_TILE[it.slot], 2, false, `slot-icon q-${it.quality}`), h(`span.item-name.${it.quality}`, it.name), h('span.small.muted', ` ${Q_ZH[it.quality]}`));
    return row;
  };

  const showItem = (i: number, animate: boolean) => {
    if (shown.has(i)) return;
    shown.add(i);
    const it = items[i];
    list.append(card(it, i, animate));
    if (animate) sfx.item(it.quality);
  };

  let looted = false;
  const showLoot = (animate: boolean) => {
    if (looted || !loot) return;
    looted = true;
    list.append(h(`div.cfx-item${elite ? '' : '.small'}${animate ? '.pop' : ''}`, loot));
  };

  const tail = () => {
    showLoot(false);
    if (none) list.append(h('div.cfx-item.muted', none));
    if (stone) {
      list.append(h('div.cfx-item.pop', ...stoneRow()));
      sfx.item('purple');
    }
    if (!rows) list.append(h('div.cfx-item.small.muted', '空的'));
  };

  const rise = (q: Quality) => {
    const step = tier(q);
    light(q);
    scene.style.setProperty('--w', `${44 + step * 26}px`);
    holder.replaceChildren(chestCanvas(c.kind, { open: false, leak: Q_COLOR[q] }, scale));
    scene.classList.add('lit');
    holder.style.setProperty('--amp', `${1 + step * 1.5}px`);
    restart(holder, 'shake');
    restart(beam, 'step');
    spark(4 + step * 3, 90 + step * 25);
    sfx.rise(step);
  };

  const hush = () => {
    scene.classList.remove('lit');
    scene.classList.add('hush');
    holder.classList.remove('shake');
    holder.replaceChildren(chestCanvas(c.kind, { open: false, runes: 0 }, scale));
  };

  const openUp = (animate: boolean) => {
    if (opened) return;
    opened = true;
    light(best);
    scene.style.setProperty('--w', `${top ? 190 : 60 + tier(best) * 32}px`);
    holder.classList.remove('shake');
    holder.replaceChildren(chestCanvas(c.kind, { open: true, glow: Q_COLOR[best] }, scale));
    scene.classList.remove('hush');
    scene.classList.add('lit', 'open');
    if (top) root.classList.add('legend');
    if (!animate) return;
    restart(holder, 'burst');
    spark(top ? 26 : grand ? 12 : 5, top ? 210 : 120);
    if (elite) {
      spark(7, 130, '#ffcf4a');
      spark(5, 150, '#6fe3ff');
    }
    if (top) restart(flash, 'on');
    sfx.open();
  };

  const finish = () => {
    if (finished) return close();
    finished = true;
    timers.splice(0).forEach(clearTimeout);
    openUp(false);
    // Skipped before the orange came out: it still gets its sound.
    if (top && !plan.order.every((i) => tier(items[i].quality) < tier('orange') || shown.has(i))) sfx.item('orange');
    if (elite) showLoot(false);
    plan.order.forEach((i) => showItem(i, false));
    tail();
    hint.textContent = '任意键收下';
    // Chests put themselves away; iron and gold leave their panel with the details.
    at(plan.hold + (none && c.result.carved ? 900 : 0) + (stone ? 900 : 0), close);
  };

  const close = () => {
    timers.splice(0).forEach(clearTimeout);
    window.removeEventListener('keydown', onKey, true);
    root.remove();
    document.body.classList.remove('chest-playing');
    if (active === stop) active = null;
    done();
  };
  const stop = () => close();
  const onKey = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // A held key (the Enter that opened the lock) or a lone Shift does not skip.
    if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    finish();
  };
  window.addEventListener('keydown', onKey, true);
  root.addEventListener('click', () => finish());
  active = stop;

  light('white');
  if (c.calm) {
    sfx.open();
    return finish();
  }
  if (!grand) restart(holder, 'shake');
  plan.rises.forEach((r) => at(r.at, () => rise(r.q)));
  if (plan.hush !== null) at(plan.hush, hush);
  at(plan.open, () => openUp(true));
  if (plan.loot !== null) at(plan.loot, () => showLoot(true));
  plan.order.forEach((i, k) => at(plan.items[k], () => showItem(i, true)));
  at(plan.end, () => {
    if (!finished) finish();
  });
}

/** What writing the 言灵锁 is worth. */
export const lockRule = (kind: ChestKind): string =>
  isEliteChest(kind) ? '写对锁上的词，碎片翻倍，装备的品质掷两次取好的；写错了也照样打开。' : '写对锁上的词，箱子里的东西更好；写错了也照样打开。';
/** The animation's title, read while the chest is still shut. An elite's chest may turn out to hold no gear, so its second
 *  quality roll is not promised here: the item's own line shows it. */
export const lockSays = (kind: ChestKind, ok: boolean): string =>
  !ok ? '锁没认出来，箱子照样打开' : isEliteChest(kind) ? '锁开了，碎片翻倍' : `锁开了，品质${CHESTS[kind].items > 1 ? '各' : ''}掷两次`;

/** The chest on the 言灵锁 panel, so you see which one you got before you write. A 精英宝箱 lights its ◈ one by one. */
export function chestPicture(kind: ChestKind, calm: boolean, rune: (n: number) => void): HTMLElement {
  const all = runesOf(kind);
  const draw = (runes: number) => chestCanvas(kind, { open: false, runes }, 3);
  const box = h(`div.lock-chest${calm ? '' : '.drop'}`, draw(calm ? all : 0));
  if (!calm) {
    for (let n = 1; n <= all; n++) {
      window.setTimeout(() => {
        if (!box.isConnected) return;
        box.replaceChildren(draw(n));
        rune(n);
      }, 200 + n * 170);
    }
  }
  return box;
}
