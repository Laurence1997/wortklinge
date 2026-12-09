/** 首领战动画 3.0 (Lucas 2026-12-09, 首领和精英美术审视 2–5): each boss attacks in its own way, the letters it gives
 *  back fly into the name plate, the win lights up the hero's name, low time darkens the stage, half HP starts a second
 *  phase, an opening title card names the boss, and each backdrop gets a little ambient motion. Everything here is
 *  skipped when 「减少动效」 is on (the caller passes calm). DOM + CSS only; styles are the .bf-* block in style.css. */
import { h } from './dom';

export type BossAttack = 'slam' | 'throw' | 'rain' | 'vine' | 'void' | 'wave';
export type Ambient = 'flicker' | 'motes' | 'embers' | 'fog' | 'gold';

interface BossLook {
  attack: BossAttack;
  /** throw: the word on the paper; rain: the words that fall. */
  words?: string[];
  ambient: Ambient;
  /** Where the flickering light sits on the backdrop (percent of the stage), for flicker. */
  light?: [number, number];
  /** 第二阶段: the line it says at half HP. */
  phase: [string, string];
}

/** Keyed like bossFigureKey: '1' '2' '3' 'lina' '4'…'20'. */
export const BOSS_LOOK: Record<string, BossLook> = {
  '1': { attack: 'throw', words: ['Paket'], ambient: 'flicker', light: [50, 18], phase: ['Wer sind Sie überhaupt?', '你到底是谁？'] },
  '2': { attack: 'slam', ambient: 'gold', phase: ['Alles hat seinen Preis!', '什么都有价钱！'] },
  '3': { attack: 'throw', words: ['Fahrplan'], ambient: 'flicker', light: [70, 22], phase: ['Ihr Zug fällt aus!', '您的车取消了！'] },
  lina: { attack: 'slam', ambient: 'flicker', light: [70, 22], phase: ['Fahrkarte, bitte. Sofort!', '请出示车票，马上！'] },
  '4': { attack: 'slam', ambient: 'motes', phase: ['Formular unvollständig!', '表格没填完！'] },
  '5': { attack: 'throw', words: ['Rezept'], ambient: 'flicker', light: [48, 22], phase: ['Das tut doch gar nicht weh …', '这根本不疼……'] },
  '6': { attack: 'wave', ambient: 'fog', phase: ['Der Nebel wird dichter.', '雾越来越浓了。'] },
  '7': { attack: 'rain', words: ['§', '§ 3', '§ 12', 'Abs. 4'], ambient: 'motes', phase: ['Haben Sie das Kleingedruckte gelesen?', '小字你读了吗？'] },
  '8': { attack: 'wave', ambient: 'motes', phase: ['Die Zeit steht still.', '时间停住了。'] },
  '9': { attack: 'throw', words: ['Absage'], ambient: 'flicker', light: [50, 20], phase: ['Warum sollten wir Sie nehmen?', '我们凭什么要你？'] },
  '10': { attack: 'rain', words: ['Eilmeldung', '+++', 'Breaking'], ambient: 'flicker', light: [50, 16], phase: ['Und nun die Nachrichten …', '下面播报新闻……'] },
  '11': { attack: 'rain', words: ['ABGELEHNT'], ambient: 'motes', phase: ['Ihr Antrag wird abgelehnt.', '您的申请被驳回。'] },
  '12': { attack: 'void', ambient: 'fog', phase: ['Das ist mir egal.', '我无所谓。'] },
  '13': { attack: 'rain', words: ['Grundsätzlich', 'sozusagen', 'im Prinzip', 'quasi'], ambient: 'motes', phase: ['Grundsätzlich … sozusagen …', '原则上……可以说……'] },
  '14': { attack: 'void', ambient: 'gold', phase: ['Mehr! Ich will mehr!', '更多！我要更多！'] },
  '15': { attack: 'vine', ambient: 'fog', phase: ['Der Wald schweigt.', '林子不说话了。'] },
  '16': { attack: 'wave', ambient: 'flicker', light: [50, 10], phase: ['Wer bin ich wirklich?', '我到底是谁？'] },
  '17': { attack: 'vine', ambient: 'motes', phase: ['Das ist nie passiert.', '这件事从没发生过。'] },
  '18': { attack: 'slam', ambient: 'motes', phase: ['Ruhe im Saal!', '肃静！'] },
  '19': { attack: 'void', ambient: 'fog', phase: ['Nichts bedeutet etwas.', '什么都没有意义。'] },
  '20': { attack: 'void', ambient: 'embers', phase: ['…', '……'] },
};

const look = (key: string): BossLook => BOSS_LOOK[key] ?? BOSS_LOOK['12']!;

const later = (ms: number, fn: () => void) => window.setTimeout(fn, ms);
const kick = (el: Element | null, cls: string) => {
  if (!el) return;
  el.classList.remove('enter', cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  later(700, () => el.classList.remove(cls));
};
const center = (el: Element, host: Element) => {
  const a = el.getBoundingClientRect();
  const b = host.getBoundingClientRect();
  return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height };
};
const fx = (host: Element, cls: string, x: number, y: number, ms: number, text?: string, vars: Record<string, string> = {}) => {
  const el = h(`div.bf.${cls}`, text ?? '');
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  host.append(el);
  later(ms, () => el.remove());
  return el;
};

/** The boss's attack on a wrong (or too late) answer. Returns when the hero should flinch (ms). */
export function bossAttack(stage: HTMLElement, key: string): number {
  const foe = stage.querySelector('.st-foe');
  const me = stage.querySelector('.st-me');
  if (!foe || !me) return 0;
  const L = look(key);
  const f = center(foe, stage);
  const m = center(me, stage);
  const dx = `${Math.round(m.x - f.x)}px`;
  const dy = `${Math.round(m.y - f.y)}px`;
  switch (L.attack) {
    case 'slam': {
      kick(foe, 'bf-slam');
      later(260, () => {
        fx(stage, 'bf-shock', m.x, m.y + m.h * 0.45, 600);
        for (let i = 0; i < 6; i++) fx(stage, 'bf-debris', m.x + (i - 2.5) * 12, m.y + m.h * 0.4, 700, '', { '--dx': `${(i - 2.5) * 14}px`, '--d': `${i * 30}ms` });
      });
      return 280;
    }
    case 'throw': {
      kick(foe, 'strike');
      const word = L.words?.[0] ?? '…';
      for (let i = 0; i < 3; i++) later(i * 110, () => fx(stage, 'bf-paper', f.x - f.w * 0.2, f.y - f.h * 0.1, 620, word, { '--dx': dx, '--dy': `${Math.round(m.y - f.y) + (i - 1) * 14}px` }));
      return 600;
    }
    case 'rain': {
      kick(foe, 'bf-raise');
      const words = L.words ?? ['…'];
      for (let i = 0; i < 7; i++)
        later(40 + i * 70, () => fx(stage, 'bf-rain', m.x + (Math.random() - 0.5) * m.w * 2.2, -10, 900, words[i % words.length], { '--fall': `${Math.round(m.y + m.h * 0.3 + 10)}px` }));
      return 520;
    }
    case 'vine': {
      kick(foe, 'bf-raise');
      for (let i = 0; i < 5; i++) later(i * 60, () => fx(stage, 'bf-vine', m.x + (i - 2) * (m.w / 4), m.y + m.h * 0.5, 1150, '', { '--h': `${Math.round(m.h * (0.7 + Math.random() * 0.4))}px`, '--r': `${(i - 2) * 9}deg` }));
      return 360;
    }
    case 'void': {
      kick(foe, 'bf-raise');
      fx(stage, 'bf-void', f.x, f.y, 900, '', { '--dx': dx, '--dy': dy });
      return 640;
    }
    case 'wave': {
      kick(foe, 'bf-raise');
      for (let i = 0; i < 3; i++) later(i * 120, () => fx(stage, 'bf-wave', f.x, f.y, 700, '', { '--dx': dx }));
      return 600;
    }
  }
}

/** 答对: `letters` (the newly won letters of the hero's name) fly out of the boss into the name plate. */
export function lettersFly(stage: HTMLElement, plate: HTMLElement | null, letters: string): void {
  const foe = stage.querySelector('.st-foe');
  if (!foe || !plate || !letters) return;
  const a = foe.getBoundingClientRect();
  const b = plate.getBoundingClientRect();
  [...letters].forEach((ch, i) => {
    const sp = h('span.bf-letter', ch);
    const x0 = a.left + a.width * (0.35 + Math.random() * 0.3);
    const y0 = a.top + a.height * (0.3 + Math.random() * 0.3);
    sp.style.left = `${Math.round(x0)}px`;
    sp.style.top = `${Math.round(y0)}px`;
    sp.style.setProperty('--dx', `${Math.round(b.left + b.width / 2 - x0)}px`);
    sp.style.setProperty('--dy', `${Math.round(b.top + b.height / 2 - y0)}px`);
    sp.style.animationDelay = `${120 + i * 90}ms`;
    document.body.append(sp);
    later(1100 + i * 90, () => sp.remove());
  });
  later(820 + letters.length * 90, () => kick(plate, 'bf-plate-flash'));
}

/** 打赢: after the boss breaks, the hero's name lights up over the stage and a beam falls on the hero. */
export function winScene(stage: HTMLElement, name: string): void {
  const me = stage.querySelector('.st-me');
  const m = me ? center(me, stage) : { x: stage.clientWidth * 0.25, y: stage.clientHeight * 0.6, w: 60, h: 60 };
  fx(stage, 'bf-beam', m.x, 0, 2600);
  const word = h('div.bf-name');
  [...name].forEach((ch, i) => {
    const sp = h('span', ch);
    sp.style.animationDelay = `${300 + i * 80}ms`;
    word.append(sp);
  });
  const box = h('div.bf.bf-win', h('div.bf-win-sub', '名字回来了'), word);
  stage.append(box);
  later(3000, () => box.remove());
}

/** 登场卡: the boss's German name, Chinese name, title and region, over the stage. Never blocks typing. */
export function titleCard(stage: HTMLElement, de: string, zh: string, sub: string, short: boolean): void {
  const card = h(`div.bf-card${short ? '.short' : ''}`, h('div.bf-card-de', de), h('div.bf-card-zh', zh), sub ? h('div.bf-card-sub', sub) : '');
  stage.append(card);
  later(short ? 900 : 2300, () => card.remove());
}

/** 第二阶段: the boss cracks, the stage turns redder, and it says its line. */
export function phaseTwo(stage: HTMLElement, key: string, calm: boolean): void {
  stage.classList.add('bf-phase2');
  const foe = stage.querySelector('.st-foe');
  if (foe && !foe.querySelector('.bf-crack')) foe.append(h('i.bf-crack'));
  if (calm) return;
  kick(stage, 'quake');
  if (!foe) return;
  const f = center(foe, stage);
  const [de, zh] = look(key).phase;
  const bub = fx(stage, 'bf-say', f.x - f.w * 0.45, f.y - f.h * 0.15, 3200);
  bub.append(h('div', de), h('div.bf-say-zh', zh));
}

/** The backdrop's ambient motion (a flickering light, dust, embers, fog, glinting gold). */
export function ambient(stage: HTMLElement, key: string): void {
  const L = look(key);
  const layer = h(`div.bf-amb.${L.ambient}`);
  if (L.ambient === 'flicker') {
    const [x, y] = L.light ?? [50, 20];
    layer.style.setProperty('--x', `${x}%`);
    layer.style.setProperty('--y', `${y}%`);
  } else if (L.ambient === 'fog') {
    layer.append(h('i'), h('i'));
  } else {
    for (let i = 0; i < 14; i++) {
      const p = h('i');
      p.style.left = `${Math.round(Math.random() * 100)}%`;
      p.style.animationDelay = `${-Math.round(Math.random() * 6000)}ms`;
      p.style.animationDuration = `${4500 + Math.round(Math.random() * 3500)}ms`;
      layer.append(p);
    }
  }
  stage.querySelector('.bs-back')?.after(layer);
}
