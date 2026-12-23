import { describe, expect, it } from 'vitest';
import { MENU, menuFor } from '../src/ui/menu';
import { CONFIG } from '../src/core/config';
import { desktopChrome } from '../src/ui/title';

// 界面减法版 8 (1.0.108): the menu grows with the player, and the first minute shows only 设置 and 帮助.
const names = (level: number, opening = false) => menuFor(level, opening).map((m) => m.zh).join(' ');

describe('菜单按等级出现', () => {
  it('1 级：角色 任务 图鉴 设置 帮助', () => expect(names(1)).toBe('角色 任务 图鉴 设置 帮助'));
  it('2 级加语法', () => expect(names(2)).toBe('角色 任务 图鉴 语法 设置 帮助'));
  it('3 级加记录和排行', () => expect(names(3)).toBe('角色 任务 图鉴 语法 记录 排行 设置 帮助'));
  it('10 级加技能，之后不再变', () => {
    expect(CONFIG.region2Level).toBe(10);
    expect(names(9)).toBe(names(3));
    expect(names(10)).toBe('角色 技能 任务 图鉴 语法 记录 排行 设置 帮助');
    expect(names(200)).toBe(names(10));
  });
  it('打赢第一只怪之前只有设置和帮助', () => expect(names(1, true)).toBe('设置 帮助'));
  it('每项的名字、图标、快捷键都不重复', () => {
    for (const k of ['zh', 'icon', 'key'] as const) {
      const all = MENU.map((m) => m[k]).filter(Boolean);
      expect(new Set(all).size).toBe(all.length);
    }
  });
});

describe('只对没用电脑版 Chrome 的人说「请用 Chrome」', () => {
  const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  it('电脑版 Chrome：不说', () => expect(desktopChrome(chrome)).toBe(true));
  it.each([
    ['Edge', `${chrome} Edg/143.0.0.0`],
    ['Safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'],
    ['Firefox', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0'],
    ['手机 Chrome', 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'],
  ])('%s：说', (_, ua) => expect(desktopChrome(ua)).toBe(false));
});
