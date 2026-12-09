import { hudBump } from './rewardFx';
import { CONFIG, xpToNext } from '../core/config';
import { capAdvice, levelCapFor } from '../core/stages';
import { comboTier } from '../core/combat';
import { progressSummary } from '../core/srs';
import { maxHp, type GameState } from '../core/state';
import { WORDS } from '../data/words';
import { zoneAt } from '../game/map';
import { $, bar, clear, h } from './dom';
import { heroIcon } from './icons';
import { DEFAULT_LOOK } from '../core/look';
import { chapterOf, currentTask, isDone, taskProgress, MAIN_TASKS } from '../core/mainline';
import { RUN, runBonus, runWins } from '../core/run';
import { bankedGold } from '../core/outcomes';
import { has } from '../core/unlocks';

/** 学习主线 (1.0.31): what clicking the tracker line does (the controller opens the J panel's 学习主线 page). */
let mainClick: (() => void) | null = null;
export function onHudMain(fn: () => void): void {
  mainClick = fn;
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
let lastArgs: [GameState, string | undefined] | null = null;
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

/** place: on the scene map, the scene you stand in (1.0.12 试玩 #101); otherwise the street map's zone. */
export function renderHud(s: GameState, place?: string): void {
  const el = $('hud');
  lastArgs = [s, place];
  const min = readHudMin();
  el.className = min ? 'panel min' : 'panel';
  const p = progressSummary(s, WORDS);
  const zone = zoneAt(s.pos.x, s.pos.y, s.region ?? 1);
  const tier = comboTier(s.combo);
  const capped = s.level >= levelCapFor(s.flags) && s.xp >= xpToNext(s.level);
  // 1.0.11 试玩: at 30 / 80 / 120 / 160 the bar says which trial opens the cap.
  const capTip = capped ? capAdvice(s.level, s.flags) : null;
  clear(el).append(
    h(
      'div.name',
      heroIcon(s.look ?? DEFAULT_LOOK, 2),
      h('span.nm', s.name),
      h('span', `Lv ${s.level}`),
      h('button.hud-min', { onclick: toggleHudMin, title: min ? '展开状态框' : '收起状态框（只留生命和经验）' }, min ? '+' : '–'),
    ),
    // 状态框 (Lucas 11-26: 血条里的数字看不清): taller bars, white numbers with a dark edge, label left and
    // numbers right; the counters sit in a 3-column grid with the number above its name.
    bar('hp', s.hp, maxHp(s), '生命', `${s.hp} / ${maxHp(s)}`),
    // 1.0.12 试玩 #91: at the top level the bar says 满级; its experience now fills toward the next 言灵精通 point.
    s.level >= CONFIG.levelCap
      ? xpTag(bar('xp', s.xp, xpToNext(s.level), '满级 · 攒言灵精通', `${s.xp} / ${xpToNext(s.level)}`))
      : xpTag(bar('xp', s.xp, xpToNext(s.level), capped ? (capTip ? `经验已满：${capTip.replace('去主城', '')}` : '经验已满：等级到当前上限') : '经验', capped ? '' : `${s.xp} / ${xpToNext(s.level)}`)),
    h(
      'div.hud-stats',
      h('div', { 'data-hud': 'gold' }, h('b.gold', String(s.gold)), h('span', '金币')),
      h('div', { 'data-hud': 'combo' }, h('b.combo', String(s.combo), tier ? ` ${tier.split(' ')[0]}` : ''), h('span', '连击')),
      h('div', h('b', String(p.guiming)), h('span', '归名')),
      h('div', h('b', String(s.daily.newCount)), h('span', '今日新词')),
      h('div', h('b', String(p.due)), h('span', '待复习')),
    ),
    tripRow(s),
    h('div.hud-zone', h('span', place ?? (zone ? `${zone.zh} · ${zone.levels}` : '浓雾边缘')), s.echo ? h('span.gold', '回响未取回') : ''),
    mainLine(s),
  );
  // UI 2.0 奖励反馈: the combo counter bumps when it goes up.
  if (s.combo > lastCombo && !s.settings.lessMotion) window.setTimeout(() => hudBump('combo'), 0);
  lastCombo = s.combo;
}
let lastCombo = 0;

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
    { title: '这一趟：上次在篝火休息后连着打赢的场数。每场经验金币 +1%（最多 +20%），答错也疼一点点。回篝火休息就存下金币、连斩从头算；死了，没存的金币留在回响上。' },
    h('span', wins >= RUN.showFrom ? `这一趟 ${wins} 连斩 · +${bonus}%` : '这一趟'),
    loose ? h('span.gold', `未存 ${loose} 金币`) : '',
  );
}
