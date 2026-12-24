// The box a free answer is typed or said into: full width, several lines, growing with the text (1.0.10, Lucas). Enter
// sends and Shift+Enter starts a new line; with `multi` (小作文) Enter starts a new line and Ctrl+Enter sends.

import type { GameState } from '../core/state';
import { autoGrow, h, umlautButtons } from './dom';
import { toast } from './feedback';
import { canListen, listenOnce, stopHold } from './listen';
import { pxIcon } from './pixelIcons';

export interface ReplyOpts {
  state: GameState;
  /** `spoken`: the text is what the microphone heard, unchanged. */
  onSend: (text: string, spoken: boolean) => void;
  onEsc: () => void;
  multi?: boolean;
  /** Offers 按住说: hold to speak German (Chrome's recognition); the text lands in the box to check before sending. */
  voice?: boolean;
  send?: string;
  /** Lines it grows to before it scrolls. */
  lines?: number;
}

export function replyBox(o: ReplyOpts): { input: HTMLTextAreaElement; el: HTMLElement } {
  const input = h('textarea.ask', {
    rows: o.multi ? 6 : 3,
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: o.multi ? 'Ich …（Enter 换行，Ctrl + Enter 交）' : 'Ich …（Enter 发送，Shift + Enter 换行）',
    style: 'width:100%;box-sizing:border-box;font-size:18px;line-height:1.5;resize:vertical',
  }) as HTMLTextAreaElement;
  autoGrow(input, o.lines);
  let heard = '';
  const go = () => {
    if (input.value.trim()) o.onSend(input.value, !!heard && input.value.trim() === heard);
  };
  const mic: HTMLElement | null =
    o.voice && canListen()
      ? h(
          'button.btn',
          {
            title: '按住说德语，松开结束',
            onmousedown: async () => {
              if (!o.state.flags.voiceChatNote) {
                o.state.flags.voiceChatNote = true;
                toast('说话时 Chrome 会把录音发给 Google 识别，不想用就打字。');
              }
              mic!.replaceChildren(pxIcon('mic'), '在听……');
              const r = await listenOnce({ hold: true });
              mic!.replaceChildren(pxIcon('mic'), '按住说');
              if (r?.[0]) {
                heard = r[0].trim();
                input.value = heard;
                input.dispatchEvent(new Event('input'));
                input.focus();
              } else if (r === null) toast('用不了麦克风：在地址栏左边的网站设置里允许麦克风');
            },
            onmouseup: () => stopHold(),
            onmouseleave: () => stopHold(),
          },
          pxIcon('mic'),
          '按住说',
        )
      : null;
  input.addEventListener('keydown', (e) => {
    const composing = e.isComposing || e.keyCode === 229;
    if (e.key === 'Escape' && !composing) {
      // 不回答 Esc (an Esc that cancels an IME composition is left alone).
      e.preventDefault();
      e.stopPropagation();
      o.onEsc();
    } else if (e.key === 'Enter' && !composing && (o.multi ? e.ctrlKey || e.metaKey : !e.shiftKey)) {
      e.preventDefault();
      e.stopPropagation();
      go();
    } else e.stopPropagation(); // typing in the box never reaches the game's keys
  });
  const send = h('button.btn.primary', { onclick: go }, o.send ?? (o.multi ? '交 Ctrl+↵' : '回复 ↵'));
  return { input, el: h('div', input, h('div.typing', umlautButtons(input), mic, send)) };
}
