import type Phaser from 'phaser';
import { DARK } from '../../data/schools';
import { Spell } from './Spell';
import { densestEnemy } from './pyro.helpers';

interface Rift { x: number; y: number; life: number; max: number; tick: number; }

/** Тьма: разлом в самой плотной толпе затягивает врагов и перемалывает их. */
export class VoidRift extends Spell {
  rifts: Rift[] = [];
  rot = 0;
  cast(x: number, y: number) {
    const t = densestEnemy(this.w, x, y, 200, this.area(), []);
    if (!t) return false;
    const life = this.s('life');
    this.rifts.push({ x: t.x, y: t.y, life, max: life, tick: 0 });
    if (this.rifts.length > 2) this.rifts.shift();
  }
  onTick(dt: number) {
    super.onTick(dt);
    this.rot += dt * 3;
    const R = this.area();
    for (let i = this.rifts.length - 1; i >= 0; i--) {
      const r = this.rifts[i];
      r.life -= dt;
      if (r.life <= 0) { this.rifts.splice(i, 1); continue; }
      r.tick -= dt;
      const tick = r.tick <= 0;
      if (tick) r.tick = 0.25;
      for (const e of this.w.query(r.x, r.y, R)) {
        if (!e.boss) { e.pullT = 0.15; e.pullX = r.x; e.pullY = r.y; e.pullF = this.s('pull'); }
        if (tick) {
          this.w.hit(e, this.s('dps') * 0.25, 'dark', { dot: true });
          if (!e.active && this.flags.legion && this.w.countAllies('skeleton') < 14) this.w.spawnAlly('skeleton', e.x, e.y, 30, 14, 18);
        }
      }
    }
  }
  draw(g: Phaser.GameObjects.Graphics) {
    const R = this.area();
    for (const r of this.rifts) {
      const k = Math.min(1, r.life / 0.4, (r.max - r.life) / 0.3);
      g.fillStyle(0x000000, 0.45 * k); g.fillCircle(r.x, r.y, R * 0.35);
      g.lineStyle(1, DARK, 0.6 * k);
      for (let i = 0; i < 4; i++) { const a = this.rot + (i * Math.PI) / 2; g.beginPath(); g.arc(r.x, r.y, R * (0.5 + 0.12 * i), a, a + 1.2); g.strokePath(); }
    }
  }
}
