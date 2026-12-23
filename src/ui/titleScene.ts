// 标题画面 (美术打磨 2026-12-03 草案): a small living pixel scene above the title instead of an empty cream page —
// morning on 余烬营地: the hero with the glowing book at the camp fire, word-creatures creeping in from the right.
import { heroIcon } from './icons';
import { h } from './dom';
import { monsterCanvas, wordArt } from '../game/monsterArt';
import { DEFAULT_LOOK, type Look } from '../core/look';

// UI 到 7 分 (1.0.90): the scene fills the whole title page behind the login / character box. Logical height is
// fixed (the pixel scale follows the window height); the width follows the window's shape. Layers drift at different
// speeds and follow the mouse a little (parallax); the word-creatures wander on the right, the hero sits at the fire.
const H = 150;
const GROUND = 112;
let W = 400;

function loadSheet(url: string): Promise<HTMLImageElement> {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(im);
    im.src = url;
  });
}

/** Seeded so the scene is the same every visit. */
function seeded(n: number) {
  let s = n;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

export interface TitleScene {
  /** The scene and the name over your head: both go on the title page. */
  els: HTMLElement[];
  /** 新角色 (1.0.108): you by the fire change as you choose, instead of a second picture of you in the form. */
  setLook: (look: Look) => void;
  /** The name over your head ('' = none). */
  setName: (name: string) => void;
}

export function titleScene(look: Look = DEFAULT_LOOK): TitleScene {
  const cv = document.createElement('canvas');
  const tag = h('div.title-tag', { hidden: true });
  let tagAt = '';
  const fit = () => {
    W = Math.max(240, Math.ceil((H * window.innerWidth) / Math.max(1, window.innerHeight)));
    cv.width = W;
    cv.height = H;
  };
  fit();
  cv.className = 'title-scene';
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let mx = 0;
  const onMove = (e: MouseEvent) => (mx = e.clientX / Math.max(1, window.innerWidth) - 0.5);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('resize', fit);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  let hero = heroIcon(look, 1, true);
  // Five, each with room to walk: seven used to stand inside one another. The nearest (lowest) is drawn last.
  const foes = ['zukunft', 'brot', 'fallen', 'wahrheit', 'schild']
    .map((id, i) => ({
      cv: monsterCanvas(null, wordArt({ id, pos: id === 'fallen' ? 'v' : 'n', cat: '抽象' }), null),
      fx: 0.58 + i * 0.085, // share of the width where it wanders
      y: GROUND - 10 + [2, 16, 6, 0, 13][i],
      ph: i * 1.3,
      sp: 0.00011 + (i % 3) * 0.00004,
    }))
    .sort((a, b) => a.y - b.y);
  let town: HTMLImageElement | null = null;
  void loadSheet('./art/kenney-tiny-town.png').then((im) => (town = im));
  const tile = (n: number, x: number, y: number) => {
    if (town?.complete && town.naturalWidth) ctx.drawImage(town, (n % 12) * 16, Math.floor(n / 12) * 16, 16, 16, x, y, 16, 16);
  };
  const r = seeded(7);
  const grass = Array.from({ length: 160 }, () => [0, 0, 1, 2][Math.floor(r() * 4)]);
  const hill = (base: number, amp: number, f: number, ph: number, color: string, shift = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 2) { const u = x + shift; ctx.lineTo(x, Math.round(base - amp * (0.6 * Math.sin(u * f + ph) + 0.4 * Math.sin(u * f * 2.3 + ph * 2)))); }
    ctx.lineTo(W, GROUND);
    ctx.fill();
  };
  const draw = (t: number) => {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#8fcbe6');
    sky.addColorStop(0.55, '#cfe8ef');
    sky.addColorStop(0.85, '#fbe4c2');
    sky.addColorStop(1, '#ffd29a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const px = (k: number) => Math.round(mx * k); // parallax: nearer layers move more
    // sun with a stepped halo
    const sx = Math.round(W * 0.82) - px(2);
    ctx.fillStyle = 'rgba(255,243,200,.35)';
    ctx.fillRect(sx - 15, 9, 30, 22); ctx.fillRect(sx - 12, 6, 24, 28);
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath();
    ctx.arc(sx, 20, 9, 0, Math.PI * 2);
    ctx.fill();
    // two cloud layers, the far one slower
    const cloud = (cx: number, cy: number, w: number, sp: number, a: number, k: number) => {
      const x = ((((cx + t * sp - px(k)) % (W + 60)) + W + 60) % (W + 60)) - 30;
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.round(x), cy, w, 3);
      ctx.fillRect(Math.round(x) + 4, cy - 2, w - 8, 2);
      ctx.fillRect(Math.round(x) + 8, cy - 4, Math.max(4, w - 18), 2);
    };
    const slow = calm ? 0 : 1;
    for (let i = 0; i < Math.ceil(W / 70); i++) cloud(i * 70 + 13, 12 + ((i * 7) % 15), 18 + ((i * 5) % 10), 0.0025 * slow, 0.55, 2);
    for (let i = 0; i < Math.ceil(W / 110); i++) cloud(i * 110 + 40, 30 + ((i * 11) % 18), 26 + ((i * 3) % 12), 0.0055 * slow, 0.9, 4);
    // far mountains, hills, near hills
    hill(GROUND - 30, 12, 0.018, 2, '#b7c9d8', px(3));
    hill(GROUND - 18, 8, 0.026, 5, '#a9cf8a', px(6));
    hill(GROUND - 6, 5, 0.045, 3, '#8cc26b', px(10));
    // ground
    const g0 = -((px(14) % 16) + 16) % 16;
    for (let i = 0; i * 16 + g0 < W; i++) {
      tile(grass[i % grass.length], g0 + i * 16, GROUND);
      tile(grass[(i + 7) % grass.length], g0 + i * 16, GROUND + 16);
      tile(grass[(i + 3) % grass.length], g0 + i * 16, GROUND + 32);
    }
    if (!town?.naturalWidth) {
      ctx.fillStyle = '#84c669';
      ctx.fillRect(0, GROUND, W, H - GROUND);
    }
    // trees and bushes along the horizon, spread over the width
    const tx = px(12);
    for (let i = 0; i < Math.ceil(W / 34); i++) {
      if ((i * 37) % 5 === 1) continue;
      const n = (i * 13) % 3 === 0 ? 3 : 4;
      const x = i * 34 + ((i * 17) % 11) - tx;
      tile(n, x, GROUND - 28);
      tile(n + 12, x, GROUND - 12);
    }
    for (let i = 0; i < Math.ceil(W / 60); i++) tile(5, i * 60 + 22 - tx, GROUND - 12);
    // fire glow
    const fx = Math.round(W * 0.24) - px(16);
    const fy = GROUND + 14;
    const flick = calm ? 1 : 0.85 + 0.15 * Math.sin(t / 90) * Math.sin(t / 37);
    const glow = ctx.createRadialGradient(fx, fy - 4, 1, fx, fy - 4, 40 * flick);
    glow.addColorStop(0, 'rgba(255,190,90,.6)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 46, fy - 46, 92, 70);
    // logs
    ctx.fillStyle = '#763b36';
    ctx.fillRect(fx - 6, fy + 1, 12, 2);
    ctx.fillStyle = '#bd6c4a';
    ctx.fillRect(fx - 5, fy, 4, 2);
    ctx.fillRect(fx + 1, fy, 4, 2);
    // flame: three tongues with stepped heights
    const step = calm ? 0 : Math.floor(t / 110) % 4;
    const hs = [[7, 5, 4], [6, 7, 3], [8, 4, 5], [5, 6, 6]][step];
    const tongue = (x: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, fy - h, 2, h);
      ctx.fillRect(x - 1, fy - Math.ceil(h * 0.6), 4, Math.ceil(h * 0.6));
    };
    tongue(fx - 3, hs[0], '#e38628');
    tongue(fx + 1, hs[1], '#e38628');
    tongue(fx - 1, hs[2] + 2, '#fdbe53');
    tongue(fx, Math.max(2, hs[2] - 1), '#ffd896');
    // sparks
    if (!calm)
      for (let i = 0; i < 5; i++) {
        const p = (t / 1100 + i / 5) % 1;
        ctx.fillStyle = `rgba(255,210,120,${1 - p})`;
        ctx.fillRect(Math.round(fx - 2 + i + Math.sin(p * 6 + i) * 3), Math.round(fy - 8 - p * 26), 1, 1);
      }
    // hero, book bobbing a little (the book is part of the icon)
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.fillRect(fx - 32, fy - 16 + hero.height, hero.width - 6, 2);
    ctx.drawImage(hero, fx - 34, fy - 15 + (calm ? 0 : Math.round(Math.sin(t / 500))));
    const at = `${(((fx - 26) / W) * 100).toFixed(2)}% ${(((fy - 17) / H) * 100).toFixed(2)}%`; // over the middle of the figure
    if (at !== tagAt) [tag.style.left, tag.style.top] = (tagAt = at).split(' ');
    // creatures wander on the right, turning at the ends of their walk
    for (const f of foes) {
      const ph = calm ? f.ph : t * f.sp * 6 + f.ph;
      const x = Math.round(W * f.fx + Math.sin(ph) * 5) - px(16);
      const left = Math.cos(ph) < 0;
      const bob = calm ? 0 : Math.round(Math.abs(Math.sin(t / 160 + f.ph)) * -2);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(x + 3, f.y + 15, 10, 2);
      if (left) ctx.drawImage(f.cv, x, f.y + bob);
      else { ctx.save(); ctx.translate(x + f.cv.width, 0); ctx.scale(-1, 1); ctx.drawImage(f.cv, 0, f.y + bob); ctx.restore(); }
    }
  };
  let shown = false;
  const loop = (t: number) => {
    // Gone from the page, or the title page is put away: the game is on, nothing left to draw.
    const here = cv.isConnected && !cv.closest('[hidden]');
    if (!here && (shown || t > 2000)) { window.removeEventListener('mousemove', onMove); window.removeEventListener('resize', fit); return; }
    shown = here;
    draw(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return {
    els: [cv, tag],
    setLook: (l) => (hero = heroIcon(l, 1, true)),
    setName: (n) => {
      tag.textContent = n;
      tag.hidden = !n;
    },
  };
}
