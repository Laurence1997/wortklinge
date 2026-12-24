// AI 对话和说服像聊天 (1.0.115; 游戏设计「开口说的路线」): the whole talk on one page. What was said stays, a correction and
// the words you used stand under your own line, and the other side's newest line is heard before it is read (saidLine).

import type { GameState } from '../core/state';
import { h } from './dom';
import { replyBox } from './replyBox';
import { lineKeys, saidLine, talkLog, type SaidLine, type TalkRow } from './saidLine';
import { nextKey } from './sheet';

export interface TalkPage {
  title: string;
  /** Who you talk to, short, for the log. */
  who: string;
  rows: TalkRow[];
  /** What they say now; null = still thinking. */
  now: { de: string; zh: string; notes?: string[] } | null;
  /** What is still to do (words to use, the round), under their line. */
  todo: string[];
  /** The talk is over: what came of it, and what happens once the page is closed. */
  over?: { lines: string[]; then?: () => void };
  onAnswer: (text: string, spoken: boolean) => void;
  /** Esc before the end. */
  onLeave: () => void;
  /** 「要走吗？」 is open: what comes in meanwhile waits. */
  asking?: boolean;
  /** Walked away: an answer still on its way is dropped. */
  left?: boolean;
  /** The AI could not be reached: the page is put away until a retry. */
  failed?: boolean;
  /** Kept while the page is closed for a moment. */
  said?: SaidLine;
  draft?: string;
}

/** Their line goes up into the log and yours under it; now they think. */
export function answered(p: TalkPage, text: string): void {
  if (p.now) p.rows.push({ who: p.who, de: p.now.de, zh: p.now.zh, notes: p.now.notes });
  p.rows.push({ who: '你', de: text, me: true });
  p.now = null;
  p.said = undefined;
  p.draft = '';
}

/** What there is to say about your last line. */
export function noteMine(p: TalkPage, notes: string[]): void {
  const mine = [...p.rows].reverse().find((r) => r.me);
  if (mine && notes.length) mine.notes = [...(mine.notes ?? []), ...notes];
}

export function talkPage(p: TalkPage, state: GameState, speak: (de: string, onEnd?: () => void) => void, leave: () => void): HTMLElement {
  const wrap = h('div', talkLog(p.rows));
  if (p.now) {
    p.said ??= saidLine(p.now.de, p.now.zh, { level: state.level, settings: state.settings, speak });
    wrap.append(h('div.talk-now', h('div.talk-who', p.who), p.said.el, ...(p.now.notes ?? []).map((n) => h('div.talk-note', n))));
  } else if (!p.over) wrap.append(h('div.talk-now.muted', `${p.who} 在想怎么回你……`));
  if (p.over) {
    wrap.append(...p.over.lines.map((l) => h('div.talk-end', l)), h('div.row.talk-go', nextKey('好 ↵', leave)));
    return wrap;
  }
  wrap.append(...p.todo.map((t) => h('div.small.muted', t)));
  if (!p.now) return wrap;
  const box = replyBox({ state, voice: true, onEsc: leave, onSend: (text, spoken) => p.onAnswer(text.trim(), spoken) });
  if (p.draft) box.input.value = p.draft;
  box.input.addEventListener('input', () => (p.draft = box.input.value));
  if (p.said) lineKeys(box.input, p.said);
  box.el.classList.add('talk-go');
  wrap.append(box.el);
  return wrap;
}
