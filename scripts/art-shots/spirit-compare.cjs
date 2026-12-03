const { chromium } = require('playwright');
const base = 'http://localhost:5179/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1180, height: 600 }, deviceScaleFactor: 1 });
  await p.goto(base + '?dev=1'); await p.waitForTimeout(1500);
  await p.evaluate(async (base) => {
    const { DRAWN_PAL } = await import(base + 'src/data/drawnArt.ts');
    const { WORDS } = await import(base + 'src/data/words.ts');
    const M = await import(base + 'src/game/monsterArt.ts');
    const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = base + 'art/kenney-tiny-dungeon.png'; });
    document.body.innerHTML = ''; document.body.style.cssText = 'background:#fffaf0;margin:0;padding:14px;font:13px sans-serif;color:#2d2118';
    const ids = ['ziehen','sitzen','fallen','öffnen','tragen','verschwinden','laut','schwer','scharf','klar','glücklich','ehrlich','Problem','Wahrheit','Zukunft','Fehler','Sprache','Entscheidung','wichtig','Licht','helfen','warten','vergessen'];
    const ws = ids.map((d) => WORDS.find((w) => w.de === d)).filter(Boolean);
    const row = (title, fn) => { const h = document.createElement('div'); h.textContent = title; h.style.cssText = 'font-weight:bold;margin:8px 0 6px'; document.body.append(h);
      const r = document.createElement('div'); r.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;background:#84c669;padding:8px;border-radius:6px'; document.body.append(r);
      for (const w of ws) { const cv = fn(w); cv.style.cssText = 'width:48px;height:48px;image-rendering:pixelated'; const c = document.createElement('div'); c.style.cssText = 'width:44px;text-align:center;font-size:9px;overflow:hidden'; c.append(cv, Object.assign(document.createElement('div'), { textContent: w.de })); r.append(c); } };
    const pool = M.KIND_POOL.abstract;
    row('改前：抽象词、动词、形容词共用 5 个 Kenney 幽灵（占全部 8035 个词的 71%）', (w) => { let h = 0; for (const ch of w.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return M.monsterCanvas(img, pool[h % pool.length], null); });
    row('改后：每个词一只自己的言灵（动词有腿/翅膀/火苗，形容词是史莱姆/方块，其他是飘着的球和幽灵）', (w) => M.monsterCanvas(img, M.wordArt(w), null));
    row('改后 · 蚀变区（自动换成暗红色阶）', (w) => M.monsterCanvas(img, M.wordArt(w), ['#1e0606', '#4e1616', '#8f1f24', '#d8333a', '#ffb4a8']));
  }, base);
  await p.waitForTimeout(400);
  await p.screenshot({ path: process.env.OUT, fullPage: true }); await b.close();
})();
