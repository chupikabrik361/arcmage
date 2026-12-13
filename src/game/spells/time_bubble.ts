import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

interface Bubble { x: number; y: number; r: number; life: number; max: number; }

export class TimeBubble extends Spell {
  bubbles: Bubble[] = [];
  tickT = 0;
  rot = 0;

  cast(x: number, y: number) {
    const t = this.w.nearest(x, y, 170);
    if (!t) return false;
    const life = this.s('life');
    this.bubbles.push({ x: t.x, y: t.y, r: this.area(), life, max: life });
    if (this.bubbles.length > 6) this.bubbles.shift();
    this.w.fx.ring(t.x, t.y, 4, this.area(), C.purple, 0.3, 2);
  }

  onTick(dt: number) {
    super.onTick(dt);
    this.rot += dt * 3;
    this.tickT -= dt;
    const tick = this.tickT <= 0;
    if (tick) this.tickT = 0.25;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life -= dt;
      if (b.life <= 0) { this.bubbles.splice(i, 1); continue; }
      for (const e of this.w.query(b.x, b.y, b.r)) {
        e.timeSlowT = 0.1;
        e.timeSlowMul = e.boss ? 0.5 : 0.15;
        if (tick && this.s('dps') > 0) this.w.hit(e, this.s('dps') * 0.25, 'chrono', { dot: true });
      }
      for (const p of this.w.projectiles) {
        if (!p.active || !p.hostile) continue;
        if ((p.x - b.x) ** 2 + (p.y - b.y) ** 2 < b.r * b.r) p.timeSlow = 0.08;
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const b of this.bubbles) {
      const a = Math.min(1, b.life / 0.4);
      g.fillStyle(C.purple, 0.12 * a);
      g.fillCircle(b.x, b.y, b.r);
      g.lineStyle(1, C.purple, 0.6 * a);
      g.strokeCircle(b.x, b.y, b.r);
      // стрелки часов
      g.lineStyle(2, C.light, 0.4 * a);
      g.lineBetween(b.x, b.y, b.x + Math.cos(this.rot) * b.r * 0.6, b.y + Math.sin(this.rot) * b.r * 0.6);
      g.lineBetween(b.x, b.y, b.x + Math.cos(this.rot / 12) * b.r * 0.35, b.y + Math.sin(this.rot / 12) * b.r * 0.35);
    }
  }
}
