// 标题画面 (美术打磨 2026-12-03 草案): a small living pixel scene above the title instead of an empty cream page —
// morning on 余烬营地: the hero with the glowing book at the camp fire, word-creatures creeping in from the right.
import { heroIcon } from './icons';
import { monsterCanvas, wordArt } from '../game/monsterArt';
import { DEFAULT_LOOK, type Look } from '../core/look';

const W = 240;
const H = 84;
const GROUND = 60;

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

export function titleScene(look: Look = DEFAULT_LOOK): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  cv.className = 'title-scene';
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const hero = heroIcon(look, 1, true);
  const foes = ['zukunft', 'fallen', 'laut', 'wahrheit', 'vergessen'].map((id, i) => ({
    cv: monsterCanvas(null, wordArt({ id, pos: ['n', 'v', 'adj', 'n', 'v'][i], cat: '抽象' }), null),
    x: 150 + i * 18 + (i % 2) * 4,
    y: GROUND - 14 + (i % 2) * 6,
    ph: i * 1.3,
  }));
  let town: HTMLImageElement | null = null;
  void loadSheet('./art/kenney-tiny-town.png').then((im) => (town = im));
  const tile = (n: number, x: number, y: number) => {
    if (town?.complete && town.naturalWidth) ctx.drawImage(town, (n % 12) * 16, Math.floor(n / 12) * 16, 16, 16, x, y, 16, 16);
  };
  const r = seeded(7);
  const grass = Array.from({ length: 32 }, () => [0, 0, 1, 2][Math.floor(r() * 4)]);
  const hill = (base: number, amp: number, f: number, ph: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 2) ctx.lineTo(x, Math.round(base - amp * (0.6 * Math.sin(x * f + ph) + 0.4 * Math.sin(x * f * 2.3 + ph * 2))));
    ctx.lineTo(W, GROUND);
    ctx.fill();
  };
  const draw = (t: number) => {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#bfe3f2');
    sky.addColorStop(0.7, '#fbe9cc');
    sky.addColorStop(1, '#ffd9a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // sun
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath();
    ctx.arc(200, 20, 9, 0, Math.PI * 2);
    ctx.fill();
    // clouds drifting
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [cx, cy, w] of [[30, 14, 22], [120, 9, 16], [175, 30, 18]]) {
      const x = ((cx + t * 0.004) % (W + 40)) - 20;
      ctx.fillRect(Math.round(x), cy, w, 3);
      ctx.fillRect(Math.round(x) + 4, cy - 2, w - 8, 2);
    }
    hill(GROUND - 10, 6, 0.03, 1, '#b5d98f');
    hill(GROUND - 3, 4, 0.05, 3, '#93c771');
    // ground
    for (let i = 0; i < 16; i++) {
      tile(grass[i], i * 16, GROUND);
      tile(grass[i + 16], i * 16, GROUND + 16);
    }
    if (!town?.naturalWidth) {
      ctx.fillStyle = '#84c669';
      ctx.fillRect(0, GROUND, W, H - GROUND);
    }
    // trees and bushes behind
    for (const [n, x] of [[4, 6], [3, 22], [4, 118], [3, 226]]) {
      tile(n, x, GROUND - 28);
      tile(n + 12, x, GROUND - 12);
    }
    for (const x of [40, 134]) tile(5, x, GROUND - 12);
    // fire glow
    const fx = 96;
    const fy = GROUND + 10;
    const flick = 0.85 + 0.15 * Math.sin(t / 90) * Math.sin(t / 37);
    const glow = ctx.createRadialGradient(fx, fy - 4, 1, fx, fy - 4, 34 * flick);
    glow.addColorStop(0, 'rgba(255,190,90,.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 40, fy - 40, 80, 60);
    // logs
    ctx.fillStyle = '#763b36';
    ctx.fillRect(fx - 6, fy + 1, 12, 2);
    ctx.fillStyle = '#bd6c4a';
    ctx.fillRect(fx - 5, fy, 4, 2);
    ctx.fillRect(fx + 1, fy, 4, 2);
    // flame: three tongues with stepped heights
    const step = Math.floor(t / 110) % 4;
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
    for (let i = 0; i < 3; i++) {
      const p = ((t / 900 + i / 3) % 1);
      ctx.fillStyle = `rgba(255,210,120,${1 - p})`;
      ctx.fillRect(Math.round(fx - 2 + i * 2 + Math.sin(p * 6 + i) * 2), Math.round(fy - 8 - p * 18), 1, 1);
    }
    // hero, book bobbing a little (the book is part of the icon)
    ctx.drawImage(hero, 62, GROUND - 1 + Math.round(Math.sin(t / 500)));
    // creatures creeping
    for (const f of foes) {
      const bob = Math.round(Math.sin(t / 380 + f.ph) * 1.5);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(f.x + 3, f.y + 15, 10, 2);
      ctx.drawImage(f.cv, f.x, f.y + bob);
    }
  };
  const loop = (t: number) => {
    if (!cv.isConnected && t > 2000) return;
    draw(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return cv;
}
