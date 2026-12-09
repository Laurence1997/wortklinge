/** UI 2.0 奖励反馈 (Lucas 2026-12-10 方案 5, 游戏设计「UI 2.0」): after a win the XP and gold numbers fly from where the
 *  monster stood to their counters on the map HUD (`[data-hud=xp]`, `[data-hud=gold]`), which bump; a dropped item pops
 *  a small card for 1.5 s. Fixed-position DOM nodes, removed when done. 「减少动效」: nothing flies, the HUD just updates. */

let foeAt: { x: number; y: number } | null = null;

/** The battle remembers where the last monster stood (screen coordinates) when it falls. */
export function noteFoePoint(el: Element | null | undefined): void {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.width) foeAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function target(kind: string): HTMLElement | null {
  const t = document.querySelector<HTMLElement>(`#hud [data-hud="${kind}"]`);
  if (!t || !t.offsetParent) return null;
  return t;
}

/** Bump a HUD counter (it scales up once). */
export function hudBump(kind: string): void {
  const t = target(kind);
  if (!t) return;
  t.classList.remove('hud-bump');
  void t.offsetWidth;
  t.classList.add('hud-bump');
}

/** +N 经验 / +N 金币 fly to the HUD. */
export function rewardFly(xp: number, gold: number, calm: boolean): void {
  if (calm) return;
  const from = foeAt ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  foeAt = null;
  const one = (kind: 'xp' | 'gold', text: string, delay: number) => {
    const t = target(kind);
    if (!t) return;
    window.setTimeout(() => {
      const r = t.getBoundingClientRect();
      const n = document.createElement('div');
      n.className = `reward-fly ${kind}`;
      n.textContent = text;
      n.style.left = `${from.x}px`;
      n.style.top = `${from.y}px`;
      n.style.setProperty('--dx', `${r.left + r.width / 2 - from.x}px`);
      n.style.setProperty('--dy', `${r.top + r.height / 2 - from.y}px`);
      document.body.append(n);
      window.setTimeout(() => (n.remove(), hudBump(kind)), 760);
    }, delay);
  };
  if (xp > 0) one('xp', `+${xp} 经验`, 0);
  if (gold > 0) one('gold', `+${gold}`, 140);
}

/** A dropped item: a small card with its icon, name and quality frame. */
export function dropCard(icon: HTMLElement | null, name: string, quality: string, qualityZh: string, calm: boolean): void {
  document.querySelector('.drop-card')?.remove();
  const c = document.createElement('div');
  c.className = `drop-card q-${quality}${calm ? ' calm' : ''}`;
  if (icon) c.append(icon);
  const t = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = name;
  const s = document.createElement('span');
  s.textContent = `掉落 · ${qualityZh}`;
  t.append(b, s);
  c.append(t);
  document.body.append(c);
  window.setTimeout(() => c.remove(), 1600);
}
