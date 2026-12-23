/** 归名独占画面 (1.0.108, 游戏设计「界面减法版 · 归名」): when a name comes back, a word is cut for good or a level is
 *  reached, the whole screen is that one moment — dark, the figure glowing in the middle, the word in big letters, read
 *  aloud once. At most a second each; any key or click goes on. Everything else a kill brings (XP, gold, drops, notes,
 *  dialogs) waits until it is over. The numbers themselves are settled and saved before it starts, so closing the page
 *  in the middle loses nothing. */
import type { Gender } from '../core/nounPhrase';
import { ems } from './battleLine';

/** The figure in the middle: a fresh drawing of it, and where it stands on the stage right now (it comes from there). */
export type MomentFigure = { canvas: HTMLCanvasElement; from?: DOMRect } | null;

export interface Moment {
  kind: 'name' | 'level';
  /** The big line: 「das Wasser」, 「Lv 5」. */
  word: string;
  gender?: Gender | null;
  /** The line under it: the Chinese, or what the level brings. */
  sub: string;
  /** The small line: 「归名 · 你叫回来的第 5 个名字」. */
  cap: string;
  calm: boolean;
  speak?: () => void;
  /** Asked when it plays, not when it is queued: the stage may be drawn again in between. */
  figure?: () => MomentFigure;
}

export const MOMENT_MS = 1000;

let held = false;
let open = false;
let queue: Moment[] = [];
let waiting: Array<() => void> = [];

/** A moment is on the screen: keys belong to it. */
export const momentOpen = (): boolean => open;
export const momentsPending = (): boolean => queue.length > 0;

/** From here on moments queue up and everything given to afterMoment waits, until releaseMoments(). */
export function holdMoments(): void {
  held = true;
}

/** Runs now, or once the moment is over when one is due. */
export function afterMoment(f: () => void): void {
  if (held || open) waiting.push(f);
  else f();
}

export function releaseMoments(): void {
  held = false;
  if (open) return;
  const run = waiting;
  waiting = [];
  for (const f of run) f();
}

/** Queues a moment. Outside a held stretch (a level reached on the map) it plays at once. */
export function addMoment(m: Moment): void {
  queue.push(m);
  if (!held && !open) void playMoments().then(releaseMoments);
}

/** Plays what is queued, one after the other. Resolves when the last one is over or skipped. */
export async function playMoments(): Promise<void> {
  const host = typeof document === 'undefined' ? null : document.getElementById('ui');
  if (!host || !queue.length || open) {
    if (!host) queue = [];
    return;
  }
  open = true;
  const el = document.createElement('div');
  el.id = 'moment';
  // In a fight the place itself goes dark behind the figure; on the map the map does.
  const back = document.querySelector<HTMLImageElement>('#battle:not([hidden]) .st-back');
  if (back?.src) {
    const b = div('mo-back');
    b.style.backgroundImage = `url(${back.src})`;
    el.append(b);
    el.classList.add('on-stage');
  }
  const scene = div('mo-scene');
  el.append(scene);
  host.append(el);
  try {
    for (let m = queue.shift(); m; m = queue.shift()) {
      el.classList.toggle('calm', m.calm);
      await show(scene, m);
    }
  } finally {
    el.remove();
    open = false;
  }
}

function div(cls: string, text = ''): HTMLDivElement {
  const d = document.createElement('div');
  d.className = cls;
  d.textContent = text;
  return d;
}

function show(scene: HTMLElement, m: Moment): Promise<void> {
  const fig = div('mo-fig');
  const from = m.figure?.() ?? null;
  if (from) fig.append(from.canvas);
  const word = div('mo-word');
  word.style.fontSize = `${Math.floor(Math.min(104, (window.innerWidth * 0.92) / Math.max(1, ems(m.word))))}px`;
  // 冠词颜色: the article carries the colour, the noun stays white.
  const cut = /^(der|die|das) (.+)$/.exec(m.word);
  if (m.gender && cut) {
    const g = document.createElement('span');
    g.className = `g-${m.gender}`;
    g.textContent = cut[1];
    word.append(g, ` ${cut[2]}`);
  } else word.textContent = m.word;
  scene.className = `mo-scene ${m.kind}`;
  scene.replaceChildren(div('mo-ray'), fig, word, div('mo-sub', m.sub), div('mo-cap', m.cap));
  if (from?.from && !m.calm) {
    const cv = from.canvas, a = from.from, b = cv.getBoundingClientRect();
    if (b.width) {
      cv.style.transform = `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`;
      void cv.offsetWidth;
      cv.style.transition = 'transform .2s cubic-bezier(.2, .8, .3, 1)';
      cv.style.transform = '';
    }
  }
  m.speak?.();
  return new Promise((done) => {
    let timer = 0;
    const end = () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', click, true);
      done();
    };
    // The key that skips does nothing else (it must not answer, walk or open a panel).
    const key = (e: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) end();
    };
    const click = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      end();
    };
    window.addEventListener('keydown', key, true);
    window.addEventListener('pointerdown', click, true);
    timer = window.setTimeout(end, MOMENT_MS);
  });
}
