const { chromium } = require('playwright');
const OUT = process.env.OUT || 'shots';
const base = process.env.BASE || 'http://localhost:5179/';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 860 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(base + '?dev=1'); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/00-title.png` });
  const boot = async (region, level) => {
    await p.evaluate(async ({ base, region, level }) => {
      const Phaser = (await import(base + 'node_modules/.vite/deps/phaser.js')).default;
      const { Controller } = await import(base + 'src/game/controller.ts');
      const { WorldScene } = await import(base + 'src/game/WorldScene.ts');
      const st = await import(base + 'src/core/state.ts');
      const s = st.newGame('Lucas', 'student');
      s.level = level; s.hp = st.maxHp(s);
      if (level > 20) { const L = await import(base + 'src/core/loot.ts'); let k = 1; const rng = () => ((k = (k * 16807) % 2147483647) / 2147483647);
        s.equipped.pen = L.makeItem(rng, level, 'purple', 'pen'); s.equipped.coat = L.makeItem(rng, level, 'orange', 'coat'); s.equipped.amulet = L.makeItem(rng, level, 'green', 'amulet'); s.equipped.dict = L.makeItem(rng, level, 'white', 'dict');
        s.bag = [L.makeItem(rng, level, 'green', 'glasses'), L.makeItem(rng, level, 'purple', 'pen')]; }
      document.getElementById('title').hidden = true;
      const ctrl = new Controller(s, true); window.wk = ctrl;
      window.G = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', pixelArt: true, scale: { mode: Phaser.Scale.RESIZE, width: 1400, height: 860 }, scene: [], callbacks: { postBoot: (g) => g.scene.add('world', WorldScene, true, { ctrl }) } });
    }, { base, region, level });
    await p.waitForTimeout(2500);
    const close = async () => { for (let i = 0; i < 30; i++) { const h = await p.evaluate(() => document.getElementById('dialog').hidden); if (h) break; const c = await p.$('#dialog .choices button'); if (c) await c.click(); else await p.keyboard.press('Enter'); await p.waitForTimeout(80); } };
    await close();
    if (region > 1) { await p.evaluate((r) => window.wk.travel(r), region); await p.waitForTimeout(2500); await close(); }
    return close;
  };
  const shots = (process.env.SHOTS || 'map,battle').split(',');
  const regions = (process.env.REGIONS || '1').split(',').map(Number);
  for (const r of regions) {
    await p.goto(base + '?dev=1'); await p.waitForTimeout(2000);
    const close = await boot(r, r === 1 ? 5 : r * 9);
    if (shots.includes('map')) await p.screenshot({ path: `${OUT}/r${r}-map.png` });
    if (shots.includes('battle')) {
      await p.evaluate(() => { const m = window.wk.scene.monsters[0]; window.wk.encounter(m); });
      await p.waitForTimeout(1500); await close(); await p.waitForTimeout(600);
      await p.screenshot({ path: `${OUT}/r${r}-battle.png` });
      if (process.env.FX) {
        const shotAt = async (name, ms) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${OUT}/${name}.png` }); };
        await p.evaluate(() => { const w = window.wk; w.battleUI.hitFx({ correct: true, playerDamage: 19, crit: true, monsterDamage: 0, kills: [] }, w.battle); });
        await shotAt(`r${r}-fxA`, 240);
        await p.waitForTimeout(900);
        await p.evaluate(() => { const w = window.wk; w.battleUI.hitFx({ correct: true, playerDamage: 7, crit: false, monsterDamage: 4, kills: [] }, w.battle); });
        await shotAt(`r${r}-fxB`, 140);
        await shotAt(`r${r}-fxC`, 580);
      }
      await p.evaluate(() => { try { window.wk.battleUI.choose('attack'); } catch (e) {} }); await p.waitForTimeout(800);
      await p.screenshot({ path: `${OUT}/r${r}-battle-q.png` });
      await p.evaluate(() => { const ui = window.wk.battleUI; if (ui.question) ui.submit(ui.question.answer ?? ''); }); await p.waitForTimeout(260);
      await p.screenshot({ path: `${OUT}/r${r}-battle-fx1.png` }); await p.waitForTimeout(500);
      await p.screenshot({ path: `${OUT}/r${r}-battle-fx2.png` }); await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/r${r}-battle-hit.png` });
      await p.evaluate(() => { try { window.wk.flee(); } catch (e) {} }); await p.waitForTimeout(800); await close();
    }
    for (const pn of ['hero', 'talents', 'words', 'bigmap', 'codex']) if (shots.includes(pn)) {
      await p.evaluate((pn) => window.wk.panels.show(pn), pn); await p.waitForTimeout(900);
      await p.screenshot({ path: `${OUT}/r${r}-${pn}.png` });
      await p.evaluate(() => window.wk.panels.close()); await p.waitForTimeout(300);
    }
    if (shots.includes('boss') && r >= 4) {
      await p.evaluate(async ({ base, r }) => { const { startBoss } = await import(base + 'src/core/boss.ts'); const w = window.wk; w.boss = startBoss(w.state, w.rng, 7, undefined, r); w.bossUI.open(w.boss); }, { base, r });
      await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/r${r}-boss.png` });
      await p.evaluate(() => location.reload());
    }
  }
  await b.close();
})();
