// 菜单 (1.0.108, 界面减法版 8): one list for the buttons at the top right and the tabs inside the panels, and from which
// level each shows. Before that its key works all the same (a player who knows G may press G).
import { CONFIG } from '../core/config';
import type { PxIcon } from './pixelIcons';

export type MenuId = 'hero' | 'talents' | 'quests' | 'words' | 'rules' | 'data' | 'account' | 'settings' | 'help';

export interface MenuEntry {
  id: MenuId;
  zh: string;
  key: string;
  icon: PxIcon;
  /** Shown from this level. */
  from: number;
}

export const MENU: MenuEntry[] = [
  { id: 'hero', zh: '角色', key: 'C', icon: 'hero', from: 1 },
  { id: 'talents', zh: '技能', key: 'T', icon: 'skill', from: CONFIG.region2Level },
  { id: 'quests', zh: '任务', key: 'J', icon: 'quest', from: 1 },
  { id: 'words', zh: '图鉴', key: 'B', icon: 'codex', from: 1 },
  // 考纲对照 (Lucas 2026-12-10「随时可以查询不熟悉的语法」): the grammar book, key G.
  { id: 'rules', zh: '语法', key: 'G', icon: 'gram', from: 2 },
  { id: 'data', zh: '记录', key: '', icon: 'log', from: 3 },
  { id: 'account', zh: '排行', key: '', icon: 'rank', from: 3 },
  { id: 'settings', zh: '设置', key: '', icon: 'gear', from: 1 },
  { id: 'help', zh: '帮助', key: 'H', icon: 'help', from: 1 },
];

export const MENU_BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m])) as Record<MenuId, MenuEntry>;

/** What the menu shows now. `opening` = the first minute, before the first monster is beaten. */
export function menuFor(level: number, opening = false): MenuEntry[] {
  return MENU.filter((m) => (opening ? m.id === 'settings' || m.id === 'help' : level >= m.from));
}
