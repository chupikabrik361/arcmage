/**
 * Автозабеги без читов: бот кайтит и выбирает карточки, как средний игрок
 * (эволюции → своя школа → пассивки). Печатает, сколько маг прожил.
 * Запуск: npm run build && npx vite preview --port 4173 &  node scripts/survival.cjs pyro,cryo [макс_минут]
 */
const { chromium } = require('playwright');
const schools = (process.argv[2] || 'pyro,cryo,electro,necro,blood,chrono,runes').split(',');
const MAXMIN = +(process.argv[3] || 7);
// ускорение симуляции: update сцены вызывается SPEED раз за кадр (время забега считается честно)
const SPEED = +(process.env.SPEED || 3);
const STAND = process.env.STAND === '1';
const OWN = { pyro: 'Пиромантия', cryo: 'Криомантия', electro: 'Электромантия', necro: 'Некромантия', blood: 'Магия крови', chrono: 'Хрономантия', runes: 'Рунология', wind: 'Аэромантия', light: 'Магия света', dark: 'Магия тьмы' };

(async () => {
  const b = await chromium.launch();
  for (const school of schools) {
    const p = await b.newPage({ viewport: { width: 390, height: 780 } });
    p.on('pageerror', (e) => console.error('PAGEERR', e.message));
    await p.goto(`http://localhost:4173/?debug=1&autostart=${school}`);
    await p.waitForTimeout(1200);
    // все школы открыты: в настоящей игре школу открывают до того, как ею играть, и её заклинания есть в карточках
    await p.evaluate((all) => { window.__profile.data.unlockedSchools = all; }, Object.keys(OWN));
    await p.evaluate(([SPEED, STAND]) => {
      const w0 = window.game.scene.getScene('Game');
      const orig = w0.sys.sceneUpdate;
      w0.sys.sceneUpdate = function (t, d) { for (let i = 0; i < SPEED; i++) orig.call(this, t, d); };
      window.__lv = [];
      setInterval(() => { const w = window.game.scene.getScene('Game'); const m = Math.floor(w.runTime / 60); if (w.player && !window.__lv[m]) window.__lv[m] = w.player.level; }, 200);
      const joy = window.__joy;
      let ang = 0;
      setInterval(() => {
        const w = window.game.scene.getScene('Game');
        if (!w || !w.player) return;
        let fx = 0, fy = 0;
        const pl = w.player;
        for (const e of w.enemies) {
          if (!e.active) continue;
          const dx = pl.x - e.x, dy = pl.y - e.y, d2 = dx * dx + dy * dy;
          const R = e.boss ? 160 : 110;
          if (d2 < R * R && d2 > 1) { const k = (e.boss ? 4 : 1) / d2; fx += dx * k; fy += dy * k; }
        }
        let best = null, bd = 1e9;
        for (const g of w.gems) if (g.active) { const d = (g.x - pl.x) ** 2 + (g.y - pl.y) ** 2; if (d < bd) { bd = d; best = g; } }
        ang += 0.015;
        const n = Math.hypot(fx, fy) || 1;
        let vx = (fx / n) * 0.9 + Math.cos(ang) * 0.5, vy = (fy / n) * 0.9 + Math.sin(ang) * 0.5;
        // за кристаллами идём, если рядом нет непосредственной угрозы (как живой игрок)
        let closest = 1e9;
        for (const e of w.enemies) if (e.active) closest = Math.min(closest, (e.x - pl.x) ** 2 + (e.y - pl.y) ** 2);
        if (best && bd < 140 * 140 && closest > 75 * 75) {
          const d = Math.sqrt(bd) || 1;
          vx = vx * 0.3 + ((best.x - pl.x) / d) * 1.2; vy = vy * 0.3 + ((best.y - pl.y) / d) * 1.2;
        }
        const m = Math.hypot(vx, vy) || 1;
        // STAND=1: маг почти стоит и отходит, только когда враг вплотную
        if (STAND && closest > 40 * 40) { joy.active = false; joy.x = 0; joy.y = 0; return; }
        joy.active = true; joy.x = vx / m; joy.y = vy / m;
      }, 33);
    }, [SPEED, STAND]);
    const t0 = Date.now();
    while (Date.now() - t0 < (MAXMIN * 60000) / SPEED + 60000) {
      if ((await p.evaluate(() => window.game.scene.getScene('Game').runTime)) >= MAXMIN * 60) break;
      if (await p.$('text=ТЫ ПАЛ')) break;
      const cards = await p.$$('.card');
      if (cards.length) {
        await p.waitForTimeout(120);
        const texts = await Promise.all(cards.map((c) => c.textContent()));
        const score = (t) => (t.includes('ЭВОЛЮЦИЯ') ? 100 : 0) + (t.includes(OWN[school]) ? (t.includes('Новое') ? 30 : 40) : 0)
          + (t.includes('Пассивка') ? 20 : 0) + (t.includes('Новое') ? 0 : 5) + Math.random() * 6;
        let bi = 0;
        texts.forEach((t, i) => { if (score(t) > score(texts[bi])) bi = i; });
        await cards[bi].click({ force: true }).catch(() => {});
        continue;
      }
      await p.waitForTimeout(500);
    }
    const st = await p.evaluate(() => {
      const w = window.game.scene.getScene('Game');
      return { t: Math.round(w.runTime), lvl: w.player.level, kills: w.kills, lv: (window.__lv || []).join(','), boss: w.bossesKilled, build: w.spells.map((s) => s.id + ':' + s.level).join(' ') };
    });
    const died = !!(await p.$('text=ТЫ ПАЛ'));
    console.log(`${school.padEnd(8)} ${died ? 'умер на' : 'жив на '} ${Math.floor(st.t / 60)}:${String(st.t % 60).padStart(2, '0')}  ур.${st.lvl}  убийств ${st.kills}  боссов ${st.boss}  ур.по минутам [${st.lv}]  ${st.build}`);
    await p.close();
  }
  await b.close();
})();
