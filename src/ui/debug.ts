import type Phaser from 'phaser';
import { SPELLS } from '../data/spells';
import { profile } from '../save/profile';
import type { GameScene } from '../scenes/GameScene';
import { joy } from '../game/controls';
import { h } from './dom';

/** Отладочная панель: включается параметром ?debug=1 в URL. */
export function initDebug(game: Phaser.Game) {
  if (new URLSearchParams(location.search).get('debug') !== '1') return;
  // для автотестов (scripts/balance.cjs): бот управляет магом через тот же вектор, что и джойстик
  (window as unknown as { __joy: typeof joy; __profile: typeof profile }).__joy = joy;
  (window as unknown as { __profile: typeof profile }).__profile = profile;
  let scene: GameScene | null = null;
  game.events.on('debug-game', (s: GameScene) => { scene = s; });
  game.events.on('debug-menu', () => { scene = null; });

  const stats = h('div', { class: 'stats' });
  const select = h('select', null, ...SPELLS.map((s) => h('option', { value: s.id }, `${s.name} (${s.school})`)));
  const live = () => (scene && scene.sys.isActive() ? scene : null);
  const b = (label: string, fn: (s: GameScene) => void) => h('button', { onclick: () => { const s = live(); if (s) { s.cheated = true; fn(s); } } }, label);
  const panel = h('div', { id: 'debug' },
    stats,
    h('div', null,
      b('+уровень', (s) => s.addXp(s.player.xpNext - s.player.xp + 0.01)),
      b('босс', (s) => s.spawnBoss()),
      b('элита', (s) => s.spawnEliteWave()),
      b('god', (s) => { s.god = !s.god; }),
      b('+1 мин', (s) => { s.runTime += 60; }),
      h('button', { onclick: () => { profile.data.essence += 1000; profile.commit(); } }, '+1000 ✦'),
    ),
    h('div', null, select, b('взять', (s) => s.upgradeSpell(select.value)), b('макс', (s) => { s.addSpell(select.value); for (let i = 0; i < 5; i++) s.upgradeSpell(select.value); })),
  );
  document.body.append(panel);

  setInterval(() => {
    const s = live();
    const fps = game.loop.actualFps.toFixed(0);
    if (!s) { stats.textContent = `FPS ${fps}`; return; }
    let proj = 0, gems = 0, allies = 0;
    for (const p of s.projectiles) if (p.active) proj++;
    for (const g of s.gems) if (g.active) gems++;
    for (const a of s.allies) if (a.active) allies++;
    stats.textContent =
      `FPS ${fps}\nврагов ${s.aliveCount}  снарядов ${proj}\nкристаллов ${gems}  союзников ${allies}\nчастиц ${s.fx.counts()}  угроза ${s.threat}\nt=${s.runTime.toFixed(0)}c${s.god ? '  GOD' : ''}`;
  }, 250);
}
