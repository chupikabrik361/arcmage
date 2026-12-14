import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class StaticCharge extends Spell {
  charge = 0;

  onTick(dt: number) {
    const p = this.w.player;
    const need = this.s('need');
    this.charge = Math.min(need, this.charge + p.moved + this.s('rate') * dt); // копится и стоя
    if (this.charge >= need) {
      const targets = this.w.query(p.x, p.y, 150);
      if (!targets.length) return;
      this.charge = 0;
      const n = this.s('strikes') + this.w.stats.projBonus;
      for (let i = 0; i < n; i++) {
        const e = targets[(Math.random() * targets.length) | 0];
        if (!e.active) continue;
        this.w.fx.lightning(e.x + (Math.random() - 0.5) * 20, e.y - 90, e.x, e.y, C.zap, 0.18, 2);
        this.w.fx.ring(e.x, e.y, 2, 14, C.zap, 0.2, 1);
        this.w.hit(e, this.s('dmg'), 'electro');
      }
      this.w.fx.ring(p.x, p.y, 4, 30, C.zap, 0.25, 2);
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    const p = this.w.player;
    const k = this.charge / this.s('need');
    if (k <= 0.02) return;
    g.lineStyle(2, C.zap, 0.35 + 0.5 * k);
    g.beginPath();
    g.arc(p.x, p.y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
    g.strokePath();
    if (k > 0.9 && Math.random() < 0.3) this.w.fx.trail(p.x + (Math.random() - 0.5) * 20, p.y + (Math.random() - 0.5) * 20, C.zap, 0, 0, 0.15);
  }
}
