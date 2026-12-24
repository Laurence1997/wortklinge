/** 美术和动画 2.0 (Lucas 2026-12-09, 方案 1 战斗动画包): what each move looks like on the battle stage.
 *  Every effect is a few DOM nodes in the stage's .st-fx layer, animated by CSS keyframes (style.css .fx-*), removed
 *  when done. Each stays under ~0.8 s and never blocks the next question. 「减少动效」 turns all of this off (the caller
 *  checks). Positions are measured from the figures so the same code works for 1–4 monsters and any stage size. */
import type { Element as ElKind } from '../core/types';

export type FxKind =
  | 'attack' | 'storm' | 'steady' | 'split' | 'colloc' | 'seal' | 'dictate' | 'inscribe' | 'shout' | 'item';
export type FoeAttack = 'bite' | 'spit' | 'roar';

const ELEMENT_COLOR: Record<string, string> = { phys: '#ffffff', ice: '#8fe0ff', fire: '#ff8a3a', poison: '#9be35a', lightning: '#ffe14a' };
export const elementColor = (e: ElKind | null | undefined): string => ELEMENT_COLOR[e ?? 'phys'] ?? '#ffffff';

interface Pt { x: number; y: number; w: number; h: number }
function box(stage: HTMLElement, el: HTMLElement | null | undefined): Pt {
  const s = stage.getBoundingClientRect();
  const fig = el?.querySelector<HTMLElement>('.st-fig') ?? el;
  const r = fig?.getBoundingClientRect() ?? { left: s.left + s.width / 2, top: s.top + s.height / 2, width: 0, height: 0 };
  return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height };
}
function layer(stage: HTMLElement): HTMLElement {
  let l = stage.querySelector<HTMLElement>(':scope > .st-fx');
  if (!l) {
    l = document.createElement('div');
    l.className = 'st-fx';
    stage.append(l);
  }
  return l;
}
function spawn(stage: HTMLElement, cls: string, x: number, y: number, ms: number, vars: Record<string, string | number> = {}, text = ''): HTMLElement {
  const n = document.createElement('div');
  n.className = `fx ${cls}`;
  n.style.left = `${Math.round(x)}px`;
  n.style.top = `${Math.round(y)}px`;
  for (const [k, v] of Object.entries(vars)) n.style.setProperty(`--${k}`, String(v));
  if (text) n.textContent = text;
  layer(stage).append(n);
  window.setTimeout(() => n.remove(), ms);
  return n;
}
const later = (ms: number, f: () => void) => window.setTimeout(f, ms);
/** One-shot animation classes on a figure or the stage: only one plays at a time, so the newest always shows. */
export const ONE_SHOT = ['hit', 'hit-crit', 'strike', 'hurt', 'pulled', 'dodge', 'spit', 'roar', 'stop', 'quake', 'flash'];
const played = new WeakMap<HTMLElement, number>();
export function kick(el: HTMLElement | null | undefined, cls: string): void {
  if (!el) return;
  window.clearTimeout(played.get(el));
  el.classList.remove(...ONE_SHOT, cls);
  void el.offsetWidth;
  el.classList.add(cls);
  // The class goes once it has played: while it is on, the figure's idle movement is off (until 1.0.111 a monster that
  // had been hit once stood still for the rest of the fight).
  played.set(el, window.setTimeout(() => el.classList.remove(cls), 700));
}

/** Where the hero's book is (the bright square on the right of the hero icon). */
function book(stage: HTMLElement, me: HTMLElement | null): { x: number; y: number } {
  const b = box(stage, me);
  return { x: b.x + b.w * 0.28, y: b.y - b.h * 0.12 };
}

/** The hero's move lands on the foe. Returns how long the travel takes (ms) before the hit should show. */
export function castFx(stage: HTMLElement, me: HTMLElement | null, foe: HTMLElement | null, kind: FxKind, ok: boolean, color: string, word = ''): number {
  const a = book(stage, me);
  const f = box(stage, foe);
  const dx = f.x - a.x, dy = f.y - a.y;
  switch (kind) {
    case 'storm': {
      // 墨水风暴: ink drops arc from the book; a right answer rolls them into a whirl round the foe.
      for (let i = 0; i < 12; i++)
        later(i * 22, () => spawn(stage, 'fx-ink', a.x, a.y, 620, { dx: `${dx + (Math.random() - 0.5) * f.w * 0.6}px`, dy: `${dy + (Math.random() - 0.5) * f.h * 0.6}px`, arc: `${-20 - Math.random() * 40}px`, s: (3 + Math.random() * 4).toFixed(0) }));
      if (ok) later(330, () => spawn(stage, 'fx-whirl', f.x, f.y, 700, { r: `${Math.max(f.w, f.h) * 0.62}px` }));
      return 320;
    }
    case 'steady':
      // 稳住: a pale square shield rises in front of the hero.
      spawn(stage, `fx-shield${ok ? '' : ' weak'}`, a.x + 6, a.y + 8, 900, { s: `${Math.max(40, f.h * 0.6)}px` });
      return 0;
    case 'split': {
      // 拆词: a word card over the foe splits in two and flies apart.
      const card = spawn(stage, 'fx-card', f.x, f.y - f.h * 0.15, 820, {}, word || '·');
      if (ok) later(260, () => card.classList.add('cut'));
      return 260;
    }
    case 'colloc':
      // 搭配: a gold chain from the book to the foe, which is pulled in a step.
      spawn(stage, 'fx-chain', a.x, a.y, 700, { len: `${Math.hypot(dx, dy)}px`, ang: `${Math.atan2(dy, dx)}rad` });
      if (ok) later(280, () => kick(foe, 'pulled'));
      return 260;
    case 'seal':
      // 格之封印: a square stamp with N A D G at its corners drops onto the foe.
      spawn(stage, `fx-seal${ok ? '' : ' miss'}`, f.x, f.y + f.h * 0.2, 820, { s: `${Math.max(56, f.w * 0.9)}px` });
      return 300;
    case 'dictate':
      // 听写: three sound rings from the book.
      for (let i = 0; i < 3; i++) later(i * 110, () => spawn(stage, 'fx-wave', a.x, a.y, 700, { dx: `${dx}px`, dy: `${dy}px` }));
      return 380;
    case 'inscribe':
      // 铭刻: glowing runes carved into the foe; a right answer bursts them.
      for (let i = 0; i < 5; i++) later(i * 50, () => spawn(stage, `fx-rune${ok ? '' : ' fade'}`, f.x + (i - 2) * f.w * 0.16, f.y - f.h * 0.05 + (i % 2) * 10, 760, {}, 'ᚱᚹᛞᛗᛟ'[i]));
      if (ok) later(330, () => spawn(stage, 'fx-burst', f.x, f.y, 520, { c: '#ffd86a', r: `${f.w * 0.7}px` }));
      return 320;
    case 'shout':
      // 短句 / 俚语: a speech bubble flies from the hero and smacks the foe.
      spawn(stage, 'fx-bubble', a.x, a.y - 10, 520, { dx: `${dx}px`, dy: `${dy - 10}px` }, '!');
      return 300;
    case 'item':
      // 药片: green crosses rise round the hero.
      for (let i = 0; i < 5; i++) later(i * 70, () => spawn(stage, 'fx-heal', a.x - 30 + Math.random() * 40, a.y + 10, 800, {}, '+'));
      return 0;
    default:
      // 普攻: a page-edge slash across the foe in the element's colour.
      // The hero leans back first (heroActor.ts 'strike'): the slash comes with the push.
      later(150, () => spawn(stage, 'fx-slash', f.x, f.y, 380, { c: color, len: `${Math.max(60, f.w * 1.2)}px` }));
      return 160;
  }
}

/** 暴击: a short hit-stop on the foe, a crossing white flash. */
export function critFx(stage: HTMLElement, foe: HTMLElement | null, color: string): void {
  const f = box(stage, foe);
  // On top of 'hit-crit', which holds its first picture as long as the stop lasts and then shakes.
  foe?.classList.add('stop');
  later(110, () => foe?.classList.remove('stop'));
  spawn(stage, 'fx-cross', f.x, f.y, 420, { c: color, len: `${Math.max(90, f.w * 1.6)}px` });
}

/** Answer wrong: the foe sidesteps. */
export function dodgeFx(foe: HTMLElement | null): void {
  kick(foe, 'dodge');
}

/** The foe breaks apart into pixel bits. cut = 斩杀: a full-width slash first. */
export function shatterFx(stage: HTMLElement, foe: HTMLElement | null, cut: boolean): void {
  const f = box(stage, foe);
  if (cut) spawn(stage, 'fx-cut', 0, f.y, 520);
  const colors = ['#ffffff', '#ffd86a', '#2a1a14', '#e8dccf'];
  for (let i = 0; i < 18; i++) {
    const ang = Math.random() * Math.PI * 2, d = 30 + Math.random() * Math.max(50, f.w);
    later(cut ? 160 : 60, () => spawn(stage, 'fx-bit', f.x + (Math.random() - 0.5) * f.w * 0.5, f.y + (Math.random() - 0.5) * f.h * 0.5, 760, { dx: `${Math.cos(ang) * d}px`, dy: `${Math.sin(ang) * d - 20}px`, c: colors[i % colors.length]!, s: `${3 + Math.floor(Math.random() * 4)}px` }));
  }
}

/** Which way a monster attacks, from its intent and word (same word, same style). */
export function foeAttackOf(intent: { kind: string; hits: number } | undefined, wordId: string): FoeAttack {
  if (intent?.kind === 'charge') return 'roar';
  if ((intent?.hits ?? 1) > 1) return 'bite';
  let h = 0;
  for (let i = 0; i < wordId.length; i++) h = (h * 31 + wordId.charCodeAt(i)) | 0;
  return (['bite', 'spit', 'roar'] as const)[Math.abs(h) % 3]!;
}

/** The monster's attack. Returns the delay (ms) until it lands on the hero. dark = 蚀变 (red after-images). */
export function foeAttackFx(stage: HTMLElement, me: HTMLElement | null, foe: HTMLElement | null, kind: FoeAttack, dark: boolean): number {
  const m = box(stage, me);
  const f = box(stage, foe);
  if (kind === 'spit') {
    kick(foe, 'spit');
    for (let i = 0; i < 3; i++) later(80 + i * 60, () => spawn(stage, `fx-glob${dark ? ' dark' : ''}`, f.x - f.w * 0.3, f.y, 420, { dx: `${m.x - f.x + f.w * 0.3}px`, dy: `${m.y - f.y}px` }, '#%&'[i]));
    return 360;
  }
  if (kind === 'roar') {
    kick(foe, 'roar');
    for (let i = 0; i < 3; i++) later(i * 90, () => spawn(stage, `fx-roar${dark ? ' dark' : ''}`, f.x, f.y, 600, { dx: `${m.x - f.x}px` }));
    later(160, () => kick(stage, 'quake'));
    return 260;
  }
  kick(foe, 'strike');
  if (dark) spawn(stage, 'fx-after', f.x, f.y, 300, { w: `${f.w}px`, h: `${f.h}px` });
  return 140;
}

/** 连击: a counter in the stage corner; 5 / 10 / 20 change its colour and make it pop. */
export function comboFx(stage: HTMLElement, combo: number): void {
  let el = stage.querySelector<HTMLElement>(':scope > .st-combo');
  if (combo < 2) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.className = 'st-combo';
    stage.append(el);
  }
  const tier = combo >= 20 ? 3 : combo >= 10 ? 2 : combo >= 5 ? 1 : 0;
  el.dataset.t = String(tier);
  el.innerHTML = `<b>${combo}</b> 连击`;
  kick(el, 'pop');
}

/** HP bar: a pale "lost" strip that shrinks after the hit (the bar itself jumps at once). */
export function hpGhost(bar: HTMLElement | null, fromPct: number, toPct: number): void {
  if (!bar || fromPct <= toPct) return;
  const g = document.createElement('i');
  g.className = 'hp-ghost';
  g.style.left = `${toPct}%`;
  g.style.width = `${fromPct - toPct}%`;
  bar.append(g);
  later(30, () => g.classList.add('go'));
  later(900, () => g.remove());
}

/** 精英外观 (1.0.76): the elite's entrance banner, sliding in from the left; still (and shorter) with 「减少动效」. */
export function eliteBanner(stage: HTMLElement, title: string, sub: string, calm: boolean, ms = 1700): void {
  stage.querySelector(':scope > .el-banner')?.remove();
  const b = document.createElement('div');
  b.className = `el-banner${calm ? ' calm' : ''}`;
  const t = document.createElement('b');
  t.textContent = title;
  const s = document.createElement('span');
  s.textContent = sub;
  b.append(t, s);
  stage.append(b);
  b.style.setProperty('--ms', `${ms}ms`);
  later(calm ? ms - 300 : ms, () => b.remove());
}

/** 精英外观: the won part's word core flares and bursts into orange bits. */
export function eliteCoreBreak(stage: HTMLElement, core: HTMLElement | null): void {
  if (!core) return;
  const s = stage.getBoundingClientRect();
  const r = core.getBoundingClientRect();
  const x = r.left - s.left + r.width / 2, y = r.top - s.top + r.height / 2;
  core.classList.add('break');
  spawn(stage, 'fx-burst', x, y, 520, { c: '#ffd27a', r: '22px' });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    spawn(stage, 'fx-bit', x, y, 760, { dx: `${Math.cos(ang) * 34}px`, dy: `${Math.sin(ang) * 34 - 16}px`, c: i % 2 ? '#ff9a3c' : '#ffd27a', s: '4px' });
  }
}

/** 精英外观: the last part falls — a second, orange layer of shards and a column of light where it stood. */
export function eliteFinaleFx(stage: HTMLElement, foe: HTMLElement | null): void {
  const f = box(stage, foe);
  spawn(stage, 'fx-pillar', f.x, 0, 1100, { w: `${Math.max(40, f.w * 0.8)}px` });
  const colors = ['#ff9a3c', '#ffd27a', '#ffffff', '#c25a12'];
  for (let i = 0; i < 22; i++) {
    const ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * Math.max(70, f.w * 1.3);
    later(220 + (i % 4) * 40, () => spawn(stage, 'fx-bit', f.x, f.y, 900, { dx: `${Math.cos(ang) * d}px`, dy: `${Math.sin(ang) * d - 30}px`, c: colors[i % colors.length]!, s: `${4 + Math.floor(Math.random() * 4)}px` }));
  }
  later(200, () => kick(stage, 'quake'));
}
