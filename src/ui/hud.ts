import { hudBump } from './rewardFx';
import { CONFIG, xpToNext } from '../core/config';
import { capAdvice, levelCapFor } from '../core/stages';
import { comboTier, missShare } from '../core/combat';
import { progressSummary } from '../core/srs';
import { maxHp, type GameState } from '../core/state';
import { WORDS } from '../data/words';
import { zoneAt } from '../game/map';
import { $, bar, clear, h } from './dom';
import { heroIcon } from './icons';
import { pxIcon, type PxIcon } from './pixelIcons';
import { DEFAULT_LOOK } from '../core/look';
import { chapterOf, currentTask, isDone, taskProgress, MAIN_TASKS } from '../core/mainline';
import { RUN, runBonus, runWins } from '../core/run';
import { bankedGold } from '../core/outcomes';
import { has } from '../core/unlocks';
import { heldBoons } from '../core/boons';
import { boonChips, stackChip } from './boonPick';
import { stackOf, stackWorth } from '../core/gearfx';
import { rhythmDue, rhythmState } from '../core/elite';

/** 学习主线 (1.0.31): what clicking the tracker line does (the controller opens the J panel's 学习主线 page). */
let mainClick: (() => void) | null = null;
export function onHudMain(fn: () => void): void {
  mainClick = fn;
}

/** 精英按节奏 (1.0.118): what clicking the elite line does (the controller walks there). */
let eliteClick: (() => void) | null = null;
export function onHudElite(fn: () => void): void {
  eliteClick = fn;
}

/** 武器的词条 (1.0.125): the buttons in the gear row (the controller does it). */
let gearAct: { cash: () => void; call: () => void } | null = null;
export function onHudGear(acts: { cash: () => void; call: () => void }): void {
  gearAct = acts;
}
/** What the map knows and the save does not. `noX`: the 裂隙 stands here, X is its letter. `call`: 隔空点名 is worn, and waits for
 *  a won fight when nobody answered. `note`: the sentence of the 字条 you hold. */
export interface HudMap {
  noX?: boolean;
  call?: 'open' | 'wait';
  note?: string;
}

/** How far the next elite is, or where the one on this map stands (`at`). */
function eliteRow(s: GameState, at?: string): HTMLElement | string {
  if (!has(s.level, 'elite')) return '';
  if (rhythmDue(s)) {
    return at
      ? h('div.hud-elite.here', { onclick: () => eliteClick?.(), title: '点一下走过去。它掉的宝箱里才可能有装备' }, `◈ 精英在「${at}」`)
      : h('div.hud-elite', '◈ 精英快到了');
  }
  const { kills, need } = rhythmState(s);
  return kills ? h('div.hud-elite', { title: `再打倒 ${need - kills} 只怪来一只精英，它掉的宝箱里才可能有装备` }, `◈ 精英 ${kills}/${need}`) : '';
}

/** The one-line tracker under the status box: chapter, task, what is left. */
function mainLine(s: GameState): HTMLElement | string {
  const t = currentTask(s);
  if (!t) return MAIN_TASKS.every((x) => isDone(s, x)) ? h('div.hud-main.done', '★ A1 主线全部完成') : '';
  const pr = taskProgress(s, t);
  const tail = t.kind === 'scene' && pr.ready ? h('b.gold', '可以收尾 · 按 J') : h('span', pr.text);
  const title = t.zh.split('：')[0];
  return h(
    'div.hud-main',
    { onclick: () => mainClick?.(), title: `学习主线 · 第 ${t.ch} 章 ${chapterOf(t).zh}\n${t.zh}${t.chunk ? `\n${t.chunk}` : ''}\n点一下打开主线（J）` },
    h('span.gold', '★ '),
    h('span.hm-t', `${t.ch}章 · ${title}`),
    ' · ',
    tail,
  );
}

/** 1.0.12 (Lucas 11-28): the status box folds to name + 生命 + 经验, so it covers less of the map's top-left corner.
 *  Remembered per browser (localStorage, never in the save); blocked storage just starts it open. */
const HUD_MIN_KEY = 'wortklinge.hudMin';
let hudMin: boolean | null = null;
let lastArgs: [GameState, string | undefined, string | undefined, HudMap | undefined] | null = null;
function readHudMin(): boolean {
  if (hudMin === null) {
    try {
      hudMin = localStorage.getItem(HUD_MIN_KEY) === '1';
    } catch {
      hudMin = false;
    }
  }
  return hudMin;
}
function toggleHudMin(): void {
  hudMin = !readHudMin();
  try {
    localStorage.setItem(HUD_MIN_KEY, hudMin ? '1' : '0');
  } catch {
    /* private window: only this page remembers */
  }
  if (lastArgs) renderHud(...lastArgs);
}

/** place: on the scene map, the scene you stand in (1.0.12 试玩 #101); otherwise the street map's zone. eliteAt: the
 *  scene the elite on this map stands in. */
const chipSeen = new Map<string, string>();

export function renderHud(s: GameState, place?: string, eliteAt?: string, map?: HudMap): void {
  document.body.classList.toggle('calm', !!s.settings.lessMotion); // UI 到 7 分: CSS animations follow 「减少动效」
  const el = $('hud');
  lastArgs = [s, place, eliteAt, map];
  const min = readHudMin();
  el.className = min ? 'panel min' : 'panel';
  const p = progressSummary(s, WORDS);
  const zone = zoneAt(s.pos.x, s.pos.y, s.region ?? 1);
  const tier = comboTier(s.combo);
  const capped = s.level >= levelCapFor(s.flags) && s.xp >= xpToNext(s.level);
  // 1.0.11 试玩: at 30 / 80 / 120 / 160 the bar says which trial opens the cap.
  const capTip = capped ? capAdvice(s.level, s.flags) : null;
  // UI 2.0 地图信息栏减负 (1.0.81, 美术吸引力评估方案 2): the old 300 px status card (counter tiles, zone and
  // tracker lines) shrinks to one slim strip — hero, Lv, 生命 and 经验 bars, then small pixel-icon counters — with a
  // thin second line for the place, the trip and the 学习主线 tracker. Folded (–): just hero, Lv and the two bars.
  // data-hud="xp" / "gold" / "combo" mark where 奖励反馈 flies numbers to (UI 2.0 方案 5, the battle thread).
  const xpBar = s.level >= CONFIG.levelCap
    ? bar('xp', s.xp, xpToNext(s.level), '满级 · 言灵精通', `${s.xp} / ${xpToNext(s.level)}`)
    : bar('xp', s.xp, xpToNext(s.level), capped ? (capTip ? `经验已满：${capTip.replace('去主城', '')}` : '经验已满：等级到当前上限') : '经验', capped ? '' : `${s.xp} / ${xpToNext(s.level)}`);
  xpTag(xpBar);
  xpBar.title = capped && capTip ? capTip : `经验 ${s.xp} / ${xpToNext(s.level)}`;
  const hpBar = bar('hp', s.hp, maxHp(s), '生命', `${s.hp} / ${maxHp(s)}`);
  hpBar.title = `生命 ${s.hp} / ${maxHp(s)}`;
  // UI 到 7 分 (1.0.90): a counter whose number changed rolls in.
  const chip = (icon: PxIcon, value: HTMLElement | string, tip: string, key?: string) => {
    const id = key ?? icon;
    const txt = typeof value === 'string' ? value : value.textContent ?? '';
    const rolled = chipSeen.has(id) && chipSeen.get(id) !== txt;
    chipSeen.set(id, txt);
    return h('div.hud-chip', { title: tip, 'data-hud': key }, pxIcon(icon, 24), typeof value === 'string' ? h(`b.px${rolled ? '.ui7-roll' : ''}`, value) : (rolled && value.classList.add('ui7-roll'), value));
  };
  clear(el).append(
    h(
      'div.hud-strip',
      h('div.name', heroIcon(s.look ?? DEFAULT_LOOK, 2), h('span.nm', s.name), h('span.lv.px', `Lv ${s.level}`)),
      h('div.hud-bars', hpBar, xpBar),
      min
        ? ''
        : h(
            'div.hud-stats',
            // 1.0.108: a counter at 0 says nothing, so it stays away; 连击, which comes and goes, is the last one.
            s.gold ? chip('coin', s.gold > 99999 ? `${Math.floor(s.gold / 1000)}k` : String(s.gold), `金币 ${s.gold}`, 'gold') : '',
            p.guiming ? chip('check', String(p.guiming), `会的词 ${p.guiming}`) : '',
            s.daily.newCount ? chip('sparkle', String(s.daily.newCount), `今日新词 ${s.daily.newCount}`) : '',
            p.due ? chip('due', String(p.due), `待复习 ${p.due}`) : '',
            s.combo ? chip('combo', h('b.px.combo', String(s.combo)), `连击 ${s.combo}${tier ? ` · ${tier}` : ''}`, 'combo') : '',
          ),
      h('button.hud-min', { onclick: toggleHudMin, title: min ? '展开状态栏' : '收起状态栏' }, min ? '+' : '–'),
    ),
    min
      ? ''
      : h(
          'div.hud-sub',
          h('span.hud-zone', place ?? (zone ? `${zone.zh} · ${zone.levels}` : '浓雾边缘')),
          s.echo ? h('span.gold', '回响未取回') : '',
          eliteRow(s, eliteAt),
          tripRow(s),
          mainLine(s),
        ),
    // 精英三选一 (1.0.119) and what your weapons hold (1.0.125): a row of its own, only while there is something in it.
    !min && (heldBoons(s).length || stackOf(s) || map?.call) ? h('div.hud-boons', heldBoons(s).length ? boonChips(heldBoons(s), { names: true }) : '', ...stackRow(s, map), callKey(map)) : '',
    // 字条: it says who comes next, so it stays when the box is folded.
    map?.note ? h('div.hud-note', { title: '空着的那个词就是附近一只怪的名字。下一场就打它，收获多很多；先打了别的，字条就作废' }, h('b', '字条'), h('span', { lang: 'de' }, map.note)) : '',
  );
  // UI 2.0 奖励反馈: the combo counter bumps when it goes up.
  if (s.combo > lastCombo && !s.settings.lessMotion) window.setTimeout(() => hudBump('combo'), 0);
  lastCombo = s.combo;
}
let lastCombo = 0;

/** 叠写 (1.0.125): the layers go on from monster to monster, so they stand with the boons of the trip. */
function stackRow(s: GameState, map?: HudMap): HTMLElement[] {
  const n = stackOf(s);
  if (!n) return [];
  const { xp, gold } = stackWorth(s);
  return [
    stackChip(n, missShare(s), `现在收，得 ${xp} 经验、${gold} 金币`, { names: true }),
    gearKey(map?.noX ? '' : 'X', `收：+${xp} 经验`, `现在收，得 ${xp} 经验、${gold} 金币。不收就留着：叠得越高越值钱，答错也越疼，倒下就没了`, () => gearAct?.cash()),
  ];
}
const gearKey = (k: string, zh: string, tip: string, act: () => void, off = false): HTMLElement =>
  h('button.hud-key', { type: 'button', tabindex: -1, title: tip, disabled: off, onmousedown: (e: Event) => e.preventDefault(), onclick: act }, k ? h('kbd', k) : '', zh);

/** 隔空点名: the box that takes the name. */
const callKey = (map?: HudMap): HTMLElement | string =>
  map?.call
    ? map.call === 'wait'
      ? gearKey('0', '打赢一场再叫', '刚才没人应：先打赢一只怪，再叫', () => undefined, true)
      : gearKey('0', '隔空点名', '打出附近一只怪的德语名，它自己过来，第一题算你写对', () => gearAct?.call())
    : '';

/** UI 2.0 奖励反馈: the XP bar is where flying XP lands. */
function xpTag(el: HTMLElement): HTMLElement {
  el.dataset.hud = 'xp';
  return el;
}

/** 一趟出门 = 一局 (游戏性评估 2026-12-09): the trip so far — 连斩, its bonus, and the gold a death would leave on an
 *  echo (earned since the last rest). Shown once deaths cost something (4 级, 回响). */
function tripRow(s: GameState): HTMLElement | string {
  if (!has(s.level, 'echo')) return '';
  const wins = runWins(s);
  const loose = Math.max(0, s.gold - Math.min(s.gold, bankedGold(s)));
  if (wins < RUN.showFrom && !loose) return '';
  const bonus = Math.round(runBonus(s) * 100);
  return h(
    'div.hud-trip',
    { title: '休息后连着打赢：每场收获 +1%，最多 +20%，答错也更疼一点。回篝火休息就把金币存下' },
    h('span', wins >= RUN.showFrom ? `这一趟 ${wins} 连斩 · +${bonus}%` : '这一趟'),
    loose ? h('span.gold', `未存 ${loose} 金币`) : '',
  );
}
