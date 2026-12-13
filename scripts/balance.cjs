/**
 * Балансный стенд: меряет каждое заклинание в одинаковых условиях.
 * Запуск: npm run build && npx vite preview --port 4173 &  node scripts/balance.cjs [T для ур.1] [T для ур.5] [секунд_замера]
 * Нужен Playwright (npm i -D playwright, или глобальный). Игра открывается с ?debug=1.
 *
 * Условия: маг бессмертен (урон по нему считается, но не снимается), HP держится на 70%,
 * время забега заморожено на T (плотность и толщина врагов как на этой секунде), уровни не растут.
 * Бот кайтит: убегает от ближайших врагов и кружит, как живой игрок.
 * Метрики: DPS — полезный урон по врагам в секунду (без оверкилла), KPS — убийства в секунду,
 * taken — сколько урона маг получил бы в секунду (меньше = лучше контроль), hp/s — цена в здоровье.
 */
const { chromium } = require('playwright');

// уровень 1 меряем в начале забега, уровень 5 — в середине (там, где его обычно и берут)
const T1 = +(process.argv[2] || 120);
const T5 = +(process.argv[3] || 600);
const DUR = +(process.argv[4] || 12);
const URL = process.env.URL || 'http://localhost:4173/?debug=1&autostart=pyro';

// [название, список заклинаний на уровне L, эволюции]
const single = ['fireball','flame_trail','meteor','ice_shard','frost_ring','ice_wall','chain_lightning','static_charge','blink',
  'raise_dead','bone_golem','corpse_explosion','wither_aura','blood_lance','blood_nova','blood_shield','stasis_volley','time_bubble',
  'rune_turret','trap_rune','beacon_rune'];
// пассивки школ меряем в паре с базовым заклинанием школы
const pairs = [['ignite','fireball'],['shatter','frost_ring'],['shatter','ice_shard'],['overload','chain_lightning'],['vampirism','blood_lance'],
  ['bloodlust','blood_lance'],['echo','stasis_volley'],['rewind','stasis_volley'],['rune_link','rune_turret'],['corpse_explosion','fireball'],
  ['beacon_rune','trap_rune'],['time_bubble','stasis_volley']];
const evos = [
  ['burning_skeletons', ['fireball','raise_dead']], ['absolute_zero', ['frost_ring','time_bubble']], ['tesla_runes', ['chain_lightning','rune_turret']],
  ['time_loop', ['blink','rewind']], ['blood_harvest', ['corpse_explosion','blood_nova']], ['ice_fortress', ['ice_wall','beacon_rune']],
  ['plague_feast', ['wither_aura','vampirism']], ['inferno_lance', ['blood_lance','flame_trail']],
];

async function measure(page, spells, level, evo) {
  const T = level >= 5 ? T5 : T1;
  return page.evaluate(async ({ spells, level, evo, T, DUR }) => {
    const g = window.game, s = g.scene.getScene('Game'), joy = window.__joy;
    // свежий забег
    g.scene.getScene('UI').hideOverlays?.();
    s.scene.restart({ school: 'pyro' });
    await new Promise((r) => setTimeout(r, 400));
    const w = g.scene.getScene('Game');
    w.god = true; w.cheated = true; w.nextElite = 1e9; w.nextBoss = 1e9;
    for (const sp of w.spells) sp.onRemove?.();
    w.spells.length = 0; w.spellMap.clear();
    for (const id of spells) { w.addSpell(id); for (let i = 1; i < level; i++) w.upgradeSpell(id); }
    if (evo) w.applyEvolution(evo);
    let ang = 0, hpSpent = 0;
    const keep = () => {
      w.runTime = T; w.pendingPicks = 0; w.pendingChests = 0; w.player.xp = 0;
      const target = w.player.maxHp * 0.7;
      if (w.player.hp < target) { hpSpent += target - w.player.hp; }
      w.player.hp = target;
      // бот: отталкивание от врагов + кружение
      let fx = 0, fy = 0; const p = w.player;
      for (const e of w.enemies) {
        if (!e.active) continue;
        const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110 && d2 > 1) { const k = 1 / d2; fx += dx * k; fy += dy * k; }
      }
      ang += 0.02;
      const n = Math.hypot(fx, fy) || 1;
      let vx = fx / n * 0.8 + Math.cos(ang) * 0.6, vy = fy / n * 0.8 + Math.sin(ang) * 0.6;
      const m = Math.hypot(vx, vy) || 1;
      joy.active = true; joy.x = vx / m; joy.y = vy / m;
    };
    const iv = setInterval(keep, 33);
    await new Promise((r) => setTimeout(r, 3000)); // разогрев: толпа подходит
    const d0 = w.dmgDealt, k0 = w.kills, t0 = w.dmgTaken; hpSpent = 0;
    const real0 = performance.now();
    await new Promise((r) => setTimeout(r, DUR * 1000));
    const sec = (performance.now() - real0) / 1000;
    clearInterval(iv); joy.active = false;
    return { dps: (w.dmgDealt - d0) / sec, kps: (w.kills - k0) / sec, taken: (w.dmgTaken - t0) / sec, hps: hpSpent / sec };
  }, { spells, level, evo, T, DUR });
}

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 390, height: 780 } });
  page.on('pageerror', (e) => console.error('PAGEERR', e.message));
  await page.goto(URL); await page.waitForTimeout(1500);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const row = (name, r) => console.log(`${name.padEnd(36)} DPS ${r.dps.toFixed(0).padStart(5)}  KPS ${r.kps.toFixed(2).padStart(5)}  taken ${r.taken.toFixed(1).padStart(5)}  hp/s ${r.hps.toFixed(1)}`);
  console.log(`# ур.1 при T=${T1}s, ур.5 при T=${T5}s, замер ${DUR}s`);
  if (!process.env.SKIP_BASE) { row('(без заклинаний) T1', await measure(page, [], 1)); row('(без заклинаний) T5', await measure(page, [], 5)); }
  for (const L of [1, 5]) {
    if (process.env.ONLY_EVO) break;
    console.log(`\n## одиночные, уровень ${L}`);
    for (const id of single) if (!only || only.includes(id)) row(`${id} L${L}`, await measure(page, [id], L));
    console.log(`\n## пары (пассивка + база), уровень ${L}`);
    for (const [a, base] of pairs) if (!only || only.includes(a)) row(`${a}+${base} L${L}`, await measure(page, [a, base], L));
  }
  if (!only) {
    console.log('\n## эволюции (оба родителя L5 + эволюция) против тех же родителей без неё');
    for (const [evo, parents] of evos) {
      row(`${parents.join('+')} L5`, await measure(page, parents, 5));
      row(`  → ${evo}`, await measure(page, parents, 5, evo));
    }
  }
  await b.close();
})();
