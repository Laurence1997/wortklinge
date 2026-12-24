// 先听后看 (1.0.115, Lucas 2026-12-24「123456全做」第 4 项; 游戏设计「开口说的路线」): a line someone says to you in a boss
// fight, a 麻烦事, a persuasion or an AI talk. From A2 on it is heard first; its German shows once it has been said (or
// at a click / ↓), the Chinese only on request. In A1, or without a German voice, everything stands there at once.

import { hasGermanVoice } from '../game/audio';
import type { Settings } from '../core/state';
import { h } from './dom';
import { pxIcon } from './pixelIcons';

/** A2 starts here; below, the sound, the German and the Chinese come together. */
export const HEAR_FIRST = 31;

export interface SaidLine {
  el: HTMLElement;
  /** The German can be read. */
  shown(): boolean;
  show(): void;
  /** ↓: the German now; once it is there, the Chinese. */
  more(): void;
  /** ↑ */
  again(): void;
}

export interface SaidOpts {
  level: number;
  settings: Settings;
  speak: (de: string, onEnd?: () => void) => void;
  /** What is said, when it is more than the line itself. */
  spoken?: string;
  /** The Chinese stays closed at first, also in A1 (a boss fought before). */
  closed?: boolean;
  /** Runs once, when the German can be read. */
  onShown?: () => void;
}

/** Is a line heard before it can be read? */
export function hearsFirst(level: number, settings: Settings): boolean {
  return level >= HEAR_FIRST && settings.hearFirst !== false && settings.tts && hasGermanVoice();
}

export function saidLine(de: string, zh: string, o: SaidOpts): SaidLine {
  const spoken = o.spoken ?? de;
  const el = h('div.said');
  let open = false;
  let zhOpen = !!zh && (o.settings.autoZh || (!o.closed && o.level < HEAR_FIRST));
  let timer = 0;
  // Asked for again before it was through: the new sound opens the line at its end, the old one no longer reports.
  const again = () => o.speak(spoken, open ? undefined : show);
  const draw = () => {
    if (!open) {
      el.replaceChildren(h('button.btn.ghost.said-wait', { onclick: show, title: '声音念完就出德语字' }, pxIcon('sound'), '在说……　点一下直接看字 ↓'));
      return;
    }
    el.replaceChildren(
      h('div.said-de', de),
      zhOpen ? h('div.askzh', zh) : '',
      h(
        'div.said-acts',
        h('button.btn.ghost.tiny', { onclick: again, title: '再听一遍（↑）' }, pxIcon('sound'), '再听 ↑'),
        zh && !zhOpen ? h('button.btn.ghost.tiny', { onclick: more, title: '看中文（↓）' }, '中文 ↓') : '',
      ),
    );
  };
  const show = () => {
    if (open) return;
    open = true;
    window.clearTimeout(timer);
    draw();
    o.onShown?.();
  };
  const more = () => {
    if (!open) return show();
    if (!zh || zhOpen) return;
    zhOpen = true;
    draw();
  };
  if (hearsFirst(o.level, o.settings)) {
    draw();
    o.speak(spoken, show);
    // A voice that never reports its end must not keep the line hidden.
    timer = window.setTimeout(show, 3000 + spoken.length * 90);
  } else {
    o.speak(spoken);
    show();
  }
  return { el, shown: () => open, show, more, again };
}

/** ↑ hears the line again, ↓ opens it (first the German, then the Chinese). In a box with text the arrows stay the
 *  cursor's; an empty one has no use for them. */
export function lineKeys(input: HTMLInputElement | HTMLTextAreaElement, said: SaidLine): void {
  input.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if ((k !== 'ArrowUp' && k !== 'ArrowDown') || (input.tagName === 'TEXTAREA' && input.value)) return;
    e.preventDefault();
    e.stopPropagation();
    if (k === 'ArrowUp') said.again();
    else said.more();
  });
}

/** One finished line of a talk: who said it, and under it what there is to say about it. The other side's Chinese
 *  opens at a click. */
export interface TalkRow {
  who: string;
  de: string;
  zh?: string;
  me?: boolean;
  /** ✓ / ✗ / nothing. */
  mark?: boolean;
  notes?: string[];
}

export function talkLog(rows: TalkRow[]): HTMLElement | '' {
  if (!rows.length) return '';
  const log = h('div.talk-log');
  for (const r of rows) {
    const zh = r.zh ? h('span.askzh', { hidden: true }, r.zh) : null;
    const more = zh
      ? h('button.btn.ghost.tiny', { onclick: () => ((zh.hidden = false), more!.remove()), title: '看中文' }, '中文')
      : null;
    log.append(
      h(
        `div.talk-row${r.me ? '.me' : ''}`,
        r.who || r.de ? h('div', r.who ? h('span.talk-who', r.who) : '', h('span.talk-de', r.de), r.mark === undefined ? '' : h(`b.talk-mark${r.mark ? '.ok' : '.no'}`, r.mark ? ' ✓' : ' ✗'), ' ', more) : '',
        zh,
        ...(r.notes ?? []).map((n) => h('div.talk-note', n)),
      ),
    );
  }
  // The newest line is the one that matters.
  window.setTimeout(() => (log.scrollTop = log.scrollHeight), 0);
  return log;
}
