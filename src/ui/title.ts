// 标题页 (1.0.108, 界面减法版 8): one thing to do in the middle of the scene and one line of small print at the bottom.
import { applyTheme } from './theme';
import { titleScene, type TitleScene } from './titleScene';
import { heroIcon } from './icons';
import { pxIcon } from './pixelIcons';
import { DEFAULT_LOOK, HAIR_COLORS, LOOK_OPTIONS, type Look } from '../core/look';
import type { GameState } from '../core/state';
import { $, h } from './dom';

export const ORIGINS: Array<[string, string]> = [
  ['student', '留学生'],
  ['cook', '厨师'],
  ['engineer', '工程师'],
  ['nurse', '护士'],
  ['programmer', '程序员'],
];

/** 出身 (游戏设计 十二, Lucas 2026-11-25): no stats, only the topics you meet more often. Shown under the picked one. */
export const ORIGIN_INFO: Record<string, { topics: string; de: [string, string] }> = {
  student: { topics: '选课、宿舍、考试、打工', de: ['Ich studiere hier.', 'Ich studiere hier.'] },
  cook: { topics: '厨房、食材、排班、客人', de: ['Ich bin Koch.', 'Ich bin Köchin.'] },
  engineer: { topics: '项目、工地、开会、出差', de: ['Ich bin Ingenieur.', 'Ich bin Ingenieurin.'] },
  nurse: { topics: '值班、病人、休假、医院', de: ['Ich bin Pfleger.', 'Ich bin Pflegerin.'] },
  programmer: { topics: '求职、面试、远程、同事', de: ['Ich bin Programmierer.', 'Ich bin Programmiererin.'] },
};

/** The buttons of a picker keep the focus where it was: Enter in the name field still means 「在篝火旁醒来」. */
const keepFocus = (e: Event) => e.preventDefault();

/** 出身: a row of small buttons, and under it the topics the picked one brings and a line the hero could say. */
export function originPicker(start: string, gender: () => number, onChange?: (v: string) => void): { el: HTMLElement; value: () => string; refresh: () => void } {
  let cur = ORIGINS.some(([v]) => v === start) ? start : 'student';
  const line = h('p.origin-line');
  const btns = ORIGINS.map(([v, zh]) => h('button.btn.small.seg', { type: 'button', onmousedown: keepFocus, onclick: () => pick(v) }, zh));
  const refresh = () => {
    btns.forEach((b, i) => b.classList.toggle('on', ORIGINS[i][0] === cur));
    const info = ORIGIN_INFO[cur];
    line.replaceChildren(`常遇到：${info.topics}`, h('span', { lang: 'de' }, `„${info.de[gender() === 1 ? 1 : 0]}“`));
  };
  const pick = (v: string) => {
    cur = v;
    refresh();
    onChange?.(v);
  };
  refresh();
  return { el: h('div.origin-pick', h('div.segs', ...btns), line), value: () => cur, refresh };
}

type Item = Node | string | null;

/** The page every start screen shares: the scene, the game's name, the one thing to do here, one line of small print. */
export function titlePage(look?: Look): { scene: TitleScene; show: (main: Item[], foot: Item[]) => void } {
  const el = $('title');
  el.hidden = false;
  applyTheme(true, 1); // 标题页跟日常区一样明亮 (Lucas 11-26)
  const scene = titleScene(look);
  const main = h('div.tt-main');
  const foot = h('div.tt-foot');
  el.replaceChildren(h('div.box', ...scene.els, h('h1', 'Wortklinge', h('small', '失 语 纪 元')), main, foot));
  return {
    scene,
    show: (m, f) => {
      main.replaceChildren(...m.filter((x): x is Node | string => !!x));
      foot.replaceChildren(...f.filter((x): x is Node | string => !!x).map((x) => (typeof x === 'string' ? h('span', x) : x)));
    },
  };
}

/** The story in one breath, for someone who has no character yet. */
export const titleLore = (): HTMLElement => h('p.tt-lore', '一夜之间，世界的名字被吃掉了。叫对一个名字，它就会变回原样。');

/** The game is made for Chrome on a computer (语音、朗读). */
export const desktopChrome = (ua: string): boolean => /Chrome\//.test(ua) && !/Mobile|Android|Edg\/|OPR\//.test(ua);

/** Says so, only to someone who opened it in something else. */
export const browserNote = (): HTMLElement | null => (desktopChrome(navigator.userAgent) ? null : h('span.tt-warn', pxIcon('alert', 18), '请用电脑上的 Chrome 打开'));

const link = (text: string, act: () => void): HTMLElement => h('button.tt-link', { type: 'button', onclick: act }, text);

/** The page's one main button; Enter does the same. With `me`, it is you: your figure, your name, your level. */
function goButton(label: string, act: () => void, me?: GameState): HTMLElement {
  return h(
    `button.btn.primary.tt-go${me ? '.tt-me' : ''}`,
    { type: 'button', onclick: act },
    me ? h('span.tt-face', heroIcon(me.look ?? DEFAULT_LOOK, 4)) : '',
    h('span.tt-do', label, me ? h('small', `${me.name} · Lv ${me.level}`) : ''),
    h('kbd', 'Enter'),
  );
}

export function showTitle(opts: {
  /** Whether the save is up to date, or who is logged in: one short phrase, rewritten in place when it changes. */
  status: HTMLElement;
  /** The install / offline entry (net/offline.ts). */
  install: HTMLElement;
  existing: GameState | null;
  onContinue: () => void;
  onNew: (name: string, origin: string, look: Look) => void;
  onImport: (text: string) => void;
  version: string;
  /** The account's nickname: a new character starts with it instead of asking twice. */
  nick?: string;
  /** Logged in, but the cloud save could not be read (offline / timeout): never offer a fresh start up front. */
  cloudFailed?: boolean;
  onRetry?: () => void;
}): void {
  const ex = opts.existing;
  const page = titlePage(ex?.look ?? DEFAULT_LOOK);
  const version = h('span.tt-ver', `v${opts.version}`);
  // Enter (with a character: 空格 too) is the main button; Esc goes back one step.
  let enter: (() => void) | null = null;
  let esc: (() => void) | null = null;
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return esc?.();
    if ((e.target as HTMLElement | null)?.closest?.('button, input, select, textarea')) return; // these use the key themselves
    if (enter && (e.key === 'Enter' || (e.key === ' ' && enter === cont))) {
      e.preventDefault();
      enter();
    }
  };
  window.addEventListener('keydown', onKey);
  const leave = () => {
    window.removeEventListener('keydown', onKey);
    $('title').hidden = true;
  };
  const cont = () => {
    leave();
    opts.onContinue();
  };

  /** You have a character: one button. */
  const home = () => {
    if (!ex) return opts.cloudFailed ? failed() : create();
    page.scene.setLook(ex.look ?? DEFAULT_LOOK);
    page.scene.setName('');
    page.show(
      [
        // 6000 词导入 (the one save reset): say so here, before anything else, so a level-1 character is no surprise.
        ex.flags?.reset6000 ? h('p.tt-lore', '这一版换成了 6000 词的新词表，旧存档按之前的通知清空了：角色名和账号保留，从 1 级重新开始（旧存档的备份留着）。') : null,
        goButton('继续', cont, ex),
      ],
      [opts.status, opts.install, link('新角色', sure), browserNote(), version],
    );
    enter = cont;
    esc = null;
  };

  /** Lucas 11-26: a new character overwrites the save, so with a save present you first type its name to confirm. */
  const sure = () => {
    const typed = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: ex!.name }) as HTMLInputElement;
    const go = h('button.btn.primary', { type: 'button', disabled: true, onclick: () => create() }, '确认，新建角色') as HTMLButtonElement;
    typed.addEventListener('input', () => (go.disabled = typed.value.trim() !== ex!.name.trim()));
    typed.addEventListener('keydown', (e) => e.key === 'Enter' && !e.repeat && !go.disabled && go.click());
    page.show(
      [
        h(
          'div.panel.tt-ask',
          h('p', `新角色会盖掉「${ex!.name} · Lv ${ex!.level}」的存档，找不回来。`),
          h('p.small.muted', `确定的话，输入现在的角色名「${ex!.name}」：`),
          typed,
          h('div.row', h('button.btn', { type: 'button', onclick: home }, '算了'), go),
        ),
      ],
      [opts.status, version],
    );
    enter = null;
    esc = home;
    typed.focus();
  };

  /** The cloud save can't be read: no new character up front, it would overwrite the one in the cloud. */
  const failed = () => {
    const retry = () => opts.onRetry?.();
    page.show(
      [h('div.panel.tt-ask', h('p', '连不上云存档，现在读不到你的角色。'), h('p.small.muted', '检查网络后重试。先别新建角色，会盖掉云端的存档。')), goButton('重试', retry)],
      [opts.install, link('我确定没有角色，新建一个', create), browserNote(), version],
    );
    enter = retry;
    esc = null;
  };

  /** 新角色: name, looks, 出身, go. You by the fire change as you choose, with the name over your head. */
  const create = () => {
    const name = h('input', { type: 'text', maxlength: 16, placeholder: '比如 Lucas', autocomplete: 'off', value: opts.nick ?? '' }) as HTMLInputElement;
    const called = () => name.value.trim() || opts.nick?.trim() || 'Lucas';
    const look = lookSwatches(DEFAULT_LOOK, (l) => {
      page.scene.setLook(l);
      origin.refresh();
    });
    const origin = originPicker('student', () => look.value().gender);
    const start = () => {
      if (ex && !confirmOverwrite()) return;
      leave();
      opts.onNew(called(), origin.value(), look.value());
    };
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true }) as HTMLInputElement;
    file.onchange = async () => {
      const f = file.files?.[0];
      if (f) opts.onImport(await f.text());
    };
    name.addEventListener('input', () => page.scene.setName(called()));
    name.addEventListener('keydown', (e) => e.key === 'Enter' && !e.repeat && !e.isComposing && start());
    const row = (k: string, v: HTMLElement) => h('div.tt-row', h('span', k), v);
    page.scene.setLook(DEFAULT_LOOK);
    page.scene.setName(called());
    page.show(
      [
        ex ? null : titleLore(),
        h('div.panel.tt-form', row('名字', name), row('样子', look.el), row('出身', origin.el), goButton('在篝火旁醒来', start), ex ? link(`算了，继续 ${ex.name}`, cont) : ''),
        file,
      ],
      [opts.status, link('导入存档', () => file.click()), opts.install, browserNote(), version],
    );
    enter = start;
    esc = ex || opts.cloudFailed ? home : null;
    window.setTimeout(() => (name.focus({ preventScroll: true }), name.select()), 50);
  };

  home();
}

/** 性别 as two buttons and 发色 as swatches. */
function lookSwatches(start: Look, onChange: (l: Look) => void): { el: HTMLElement; value: () => Look } {
  const cur: Look = { ...start };
  const set = (k: 'gender' | 'color', i: number) => {
    (cur as unknown as Record<string, number>)[k] = i;
    mark();
    onChange({ ...cur });
  };
  const genders = LOOK_OPTIONS.gender.options.map((o, i) => h('button.btn.small.seg', { type: 'button', onmousedown: keepFocus, onclick: () => set('gender', i) }, o));
  const colors = HAIR_COLORS.map((c, i) => h('button.swatch', { type: 'button', title: `发色：${LOOK_OPTIONS.color.options[i]}`, 'aria-label': `发色：${LOOK_OPTIONS.color.options[i]}`, style: `background:${c}`, onmousedown: keepFocus, onclick: () => set('color', i) }));
  const mark = () => {
    genders.forEach((b, i) => b.classList.toggle('on', cur.gender === i));
    colors.forEach((b, i) => b.classList.toggle('on', cur.color === i));
  };
  mark();
  return { el: h('div.look-row', h('div.segs', ...genders), h('div.swatches', ...colors)), value: () => ({ ...cur }) };
}

function confirmOverwrite(): boolean {
  // A plain confirm is fine here: it only guards an irreversible overwrite.
  return window.confirm('开始新角色会覆盖现在的存档。确定吗？（可以先在游戏里导出存档）');
}

/** 性别 and 发色 with a live picture (篝火, 账号). 画风统一: 体型 and 发型 stay in the save but no longer change the figure. */
export function lookPicker(start: Look = DEFAULT_LOOK, onChange?: (l: Look) => void): { el: HTMLElement; value: () => Look } {
  const preview = h('span.look-pic', heroIcon(start, 4));
  const look = lookSwatches(start, (l) => {
    preview.replaceChildren(heroIcon(l, 4));
    onChange?.(l);
  });
  return { el: h('div.look-pick', preview, look.el), value: look.value };
}
