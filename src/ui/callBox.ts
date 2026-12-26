// 隔空点名 (1.0.125, game/mapLines.ts): the box at the foot of the map. It lists who can hear you, by their meaning only; you type one
// of their German names and Enter calls it. Esc, or a click beside it, puts the box away.

import { h, umlautButtons } from './dom';

export interface CallView {
  /** Who can hear you: the meaning, the word class, and whether it stands right here. */
  names: Array<{ zh: string; pos: string; here: boolean }>;
  /** What you called. Null: the box is done with. Text: why this was no try yet, and the box stays. */
  call: (name: string) => string | null;
}

let root: HTMLElement | null = null;

/** The map stands still while a name is being typed. */
export const callBoxOpen = (): boolean => !!root;

export function openCallBox(v: CallView): void {
  if (root) return;
  const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: '德语名，名词带冠词', 'aria-label': '叫谁的名字' }) as HTMLInputElement;
  const say = h('div.cb-say', { role: 'status' });
  const names = (here: boolean) => {
    const of = v.names.filter((x) => x.here === here);
    return of.length ? h('div.cb-row', h('span.cb-at', here ? '这里' : '旁边'), ...of.map((x) => h('span.cb-name', x.zh, h('small', x.pos)))) : '';
  };
  const el = h(
    'div#call-box.panel',
    { role: 'dialog', 'aria-label': '隔空点名' },
    h('div.cb-head', h('b', '隔空点名'), h('span', '叫出一只怪的名字，它自己过来，第一题算你写对'), h('button.btn', { type: 'button', onclick: () => close() }, h('kbd', 'Esc'), '收起')),
    names(true),
    names(false),
    h('div.typing', input, umlautButtons(input, ['ä', 'ö', 'ü', 'ß']), h('button.btn.primary', { type: 'button', onclick: () => go() }, '叫它 ↵')),
    say,
  );
  // A click on the map beside it only puts the box away: the monster under the pointer does not come.
  const back = h('div#call-back', { onclick: (e: Event) => e.target === back && close() }, el);
  // (Whatever lies above the map keeps its click.)
  const outside = (e: Event): void => {
    if (!back.contains(e.target as Node)) close();
  };
  const close = (): void => {
    if (root !== back) return;
    root = null;
    window.removeEventListener('pointerdown', outside, true);
    back.remove();
  };
  const go = (): void => {
    const name = input.value.trim();
    if (!name) return input.focus();
    // Closed first: what the call starts must not find the box in its way.
    close();
    const why = v.call(name);
    if (why === null) return;
    open();
    say.textContent = why;
    input.select();
  };
  const open = (): void => {
    root = back;
    window.addEventListener('pointerdown', outside, true);
    document.body.append(back);
    input.focus();
  };
  // The keys typed here are neither the map's nor those of the fight that Enter starts.
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.isComposing || (e.key !== 'Escape' && (e.key !== 'Enter' || e.target !== input))) return;
    e.preventDefault();
    if (e.key === 'Escape') close();
    else if (!e.repeat) go();
  });
  // A click on the paper keeps the cursor where it is.
  el.addEventListener('mousedown', (e) => e.target !== input && e.preventDefault());
  open();
}
