/**
 * Сколько секунд маг убивает элитную волну (2-я минута) и первого босса (5-я минута)
 * с типичным для этого момента билдом. Маг бессмертен, бот кайтит.
 * Запуск: npm run build && npm run preview -- --port 4173 &  node scripts/ttk.cjs
 */
const { chromium } = require('playwright');
// типичный билд: [школа, заклинания на 2-й минуте, на 5-й минуте, уровень мага на 2-й и 5-й минуте]
const BUILDS = [
  ['pyro', { fireball: 3, flame_trail: 1 }, { fireball: 4, flame_trail: 3, meteor: 2, ignite: 1 }],
  ['cryo', { ice_shard: 3, frost_ring: 1 }, { ice_shard: 4, frost_ring: 3, shatter: 2, ice_wall: 1 }],
  ['electro', { chain_lightning: 3, static_charge: 1 }, { chain_lightning: 4, static_charge: 3, overload: 2, blink: 1 }],
  ['necro', { raise_dead: 3, bone_golem: 1 }, { raise_dead: 4, bone_golem: 3, wither_aura: 2, corpse_explosion: 1 }],
  ['blood', { blood_lance: 3, blood_nova: 1 }, { blood_lance: 4, blood_nova: 3, bloodlust: 2, vampirism: 1 }],
  ['chrono', { stasis_volley: 3, time_bubble: 1 }, { stasis_volley: 4, time_bubble: 3, echo: 2, rewind: 1 }],
  ['runes', { rune_turret: 3, trap_rune: 1 }, { rune_turret: 4, trap_rune: 3, rune_link: 2, beacon_rune: 1 }],
];
const LV = [9, 17];

async function run(page, school, spells, level, T, what) {
  return page.evaluate(async ({ school, spells, level, T, what }) => {
    const g = window.game, joy = window.__joy;
    g.scene.getScene('Game').scene.restart({ school });
    await new Promise((r) => setTimeout(r, 400));
    const w = g.scene.getScene('Game');
    w.god = true; w.cheated = true; w.nextElite = 1e9; w.nextBoss = 1e9;
    for (const sp of w.spells) sp.dispose?.();
    w.spells.length = 0; w.spellMap.clear();
    for (const [id, l] of Object.entries(spells)) { w.addSpell(id); for (let i = 1; i < l; i++) w.upgradeSpell(id); }
    w.player.level = level; w.recalcStats();
    w.runTime = T;
    let ang = 0;
    const iv = setInterval(() => {
      w.runTime = T; w.pendingPicks = 0; w.pendingChests = 0; w.player.xp = 0; w.player.hp = w.player.maxHp * 0.7;
      // сундуки с элит открывают выбор карточек и ставят игру на паузу — закрываем, замер идёт без пауз
      if (w.pauses.has('levelup')) { w.pauses.delete('levelup'); w.ui.hideOverlays(); }
      let fx = 0, fy = 0; const p = w.player;
      for (const e of w.enemies) { if (!e.active) continue; const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy; const R = e.boss ? 150 : 100; if (d2 < R * R && d2 > 1) { const k = (e.boss ? 3 : 1) / d2; fx += dx * k; fy += dy * k; } }
      ang += 0.02; const n = Math.hypot(fx, fy) || 1;
      const vx = fx / n * 0.8 + Math.cos(ang) * 0.6, vy = fy / n * 0.8 + Math.sin(ang) * 0.6, m = Math.hypot(vx, vy) || 1;
      joy.active = true; joy.x = vx / m; joy.y = vy / m;
    }, 33);
    await new Promise((r) => setTimeout(r, 2500));
    if (what === 'boss') w.spawnBoss(); else w.spawnEliteWave();
    const t0 = performance.now();
    const alive = () => what === 'boss' ? w.enemies.some((e) => e.active && e.boss) : w.enemies.some((e) => e.active && e.elite);
    while (alive() && performance.now() - t0 < 120000) await new Promise((r) => setTimeout(r, 250));
    clearInterval(iv); joy.active = false;
    return (performance.now() - t0) / 1000;
  }, { school, spells, level, T, what });
}

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 390, height: 780 } });
  await page.goto((process.env.URL || 'http://localhost:4173/') + '?debug=1&autostart=pyro'); await page.waitForTimeout(1500);
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  for (const [school, early, mid] of BUILDS) {
    if (only && !only.includes(school)) continue;
    const el = await run(page, school, early, LV[0], 120, 'elite');
    const bo = await run(page, school, mid, LV[1], 300, 'boss');
    console.log(`${school.padEnd(8)} элиты (2 мин): ${el >= 119 ? '>120' : el.toFixed(0)} с   босс (5 мин): ${bo >= 119 ? '>120' : bo.toFixed(0)} с`);
  }
  await b.close();
})();
