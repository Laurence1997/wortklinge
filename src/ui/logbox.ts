// Bottom-left box: 记录 (game log) and 聊天 (全服聊天, Lucas 2026-11-25: chat + online count, nothing stored).
// Press / to type a chat line; Enter sends, Esc leaves the box.

import { h } from './dom';
import { gameLog, onGameLog } from './gamelog';
import { CHAT, chatJoined, onlineNames, blockNick, blocked, onSocial, reportChat, sendChat, social, unblockAll, type ChatMsg } from '../net/social';
import { cloud } from '../net/cloud';

export function mountLogBox(): { setVisible: (v: boolean) => void } {
  let collapsed = false;
  let tab: 'log' | 'chat' = 'log';
  let unread = 0;
  const tLog = h('button.tab.on', { onclick: () => pick('log') }, '记录');
  const tChat = h('button.tab', { onclick: () => pick('chat') }, '聊天');
  const online = h('span.chat-online');
  const tFold = h('button.tab.fold', { onclick: () => { collapsed = !collapsed; draw(); }, title: '收起 / 展开' }, '–');
  const logBox = h('div.game-log');
  const chatLog = h('div.game-log.chat-lines');
  const note = h('div.chat-status');
  const input = h('input', { maxLength: CHAT.maxLen, placeholder: '按 / 说话，Enter 发送；@名字 叫冒险者（AI）。不会保存，只有在线的人看得到' }) as HTMLInputElement;
  input.addEventListener('keydown', async (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') return input.blur();
    if (e.isComposing || e.keyCode === 229) return; // Enter that commits an IME (pinyin) composition
    if (e.key !== 'Enter') return;
    const why = await sendChat(input.value);
    if (why === null) input.value = '';
    note.textContent = why ?? '';
  });
  const chatPane = h('div', chatLog, note, input);
  const box = h('div#chat', h('div.chat-tabs', tLog, tChat, online, tFold), logBox, chatPane);
  box.hidden = true;
  document.getElementById('ui')!.append(box);
  let logCount = -1;
  // Follow the newest line unless the reader scrolled up (1.0.41, Lucas 12-04「自动滑最底下」). Whether to follow is
  // remembered from the reader's own scrolling, not measured when a line arrives: the box is hidden during battles
  // (display:none), where every size reads 0 and scrollTop cannot be set, so the old "measure, fill, jump" left it
  // stuck part-way after each fight and then took that for "scrolled up" and stopped following for good.
  const stick = new WeakMap<HTMLElement, boolean>();
  const toEnd = (el: HTMLElement) => {
    if (el.clientHeight > 0 && stick.get(el) !== false) el.scrollTop = el.scrollHeight;
  };
  const watch = (el: HTMLElement) => {
    el.addEventListener('scroll', () => {
      if (el.clientHeight > 0) stick.set(el, el.scrollHeight - el.scrollTop - el.clientHeight < 24);
    }, { passive: true });
    // Shown again (after a battle, a tab switch, unfolding) or resized: catch up to the newest line.
    new ResizeObserver(() => toEnd(el)).observe(el);
  };
  const follow = (el: HTMLElement, fill: () => void) => {
    fill();
    toEnd(el);
  };
  watch(logBox);
  watch(chatLog);
  const drawLog = () =>
    follow(logBox, () => {
      if (logCount !== gameLog.length || gameLog.length >= 200) {
        logBox.replaceChildren(...(gameLog.length ? gameLog.map((l) => h(`div.${l.tone}`, h('i', l.t), ' ', l.text)) : [h('div.info', '这里会记下每一题、每一下伤害、击杀和掉落。')]));
        logCount = gameLog.length;
      }
    });
  const time = (t: number) => new Date(t).toTimeString().slice(0, 5);
  // 屏蔽 / 举报 on another player's line (never on AI adventurers, hints or your own lines).
  const tools = (m: ChatMsg) =>
    m.me || m.ai || m.sys
      ? ''
      : h(
          'span.chat-tools',
          h('button', { title: '只在你这边隐藏这个人的消息', onclick: () => { blockNick(m.nick); note.textContent = `已屏蔽 ${m.nick}。`; } }, '屏蔽'),
          h('button', { title: '把这句话报告给开发者', onclick: async () => { note.textContent = (await reportChat(m)) ?? '已举报，谢谢。开发者会看到这句话。'; } }, '举报'),
        );
  const unblock = () => (blocked.size ? h('div.info', `你屏蔽了 ${blocked.size} 个人。`, h('button.chat-unblock', { onclick: () => { unblockAll(); note.textContent = '已取消全部屏蔽。'; } }, '全部取消')) : '');
  const drawChat = () =>
    follow(chatLog, () =>
      chatLog.replaceChildren(
        unblock(),
        ...(social.msgs.length
          ? social.msgs.map((m) => m.sys ? h('div.info', h('i', time(m.t)), ' ', m.text) : h(m.me ? 'div.me' : 'div', h('i', time(m.t)), ' ', m.ai ? h('span.ai-tag', 'AI') : '', m.ai ? ' ' : '', h('b', m.ai ? m.nick : `${m.nick} Lv${m.level}`), '：', m.text, tools(m)))
          : [h('div.info', cloud.profile ? '全服聊天：在线的人都看得到，下线就没了。' : '登录并起好昵称后才能聊天。')]),
      ),
    );
  const pick = (t: typeof tab) => {
    tab = t;
    collapsed = false;
    if (t === 'chat') unread = 0;
    draw();
  };
  const draw = () => {
    tFold.textContent = collapsed ? '+' : '–';
    tLog.classList.toggle('on', tab === 'log');
    tChat.classList.toggle('on', tab === 'chat');
    tChat.textContent = unread ? `聊天 (${unread})` : '聊天';
    online.textContent = social.ready ? `当前在线 ${social.online} 人` : chatJoined() ? '聊天连接中…' : '';
    // 1.0.26 (Lucas 12-03「只有我一个人，为啥显示 2」): hover shows who is counted (one per account, 隐身 not counted).
    online.title = social.ready ? `在线：${onlineNames().join('、') || '—'}（按账号算；5 分钟没操作或页面在后台就不算在线）` : '';
    logBox.hidden = collapsed || tab !== 'log';
    chatPane.hidden = collapsed || tab !== 'chat';
    if (!logBox.hidden) drawLog();
    if (!chatPane.hidden) drawChat();
  };
  onGameLog(() => {
    if (!logBox.hidden) drawLog();
  });
  let seen = 0;
  onSocial(() => {
    if (tab !== 'chat' || collapsed) unread += social.total - seen;
    seen = social.total;
    draw();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== '/' || box.hidden || box.offsetParent === null) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || (a as HTMLElement).isContentEditable)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    pick('chat');
    input.focus();
  }, true);
  return {
    setVisible: (v) => {
      box.hidden = !v;
      draw();
    },
  };
}
