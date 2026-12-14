import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { WIND } from '../../data/schools';
import { Spell } from './Spell';
import { windAmp, windKnock } from './gust_blade';

/** Ветер: смерчи кружат вокруг мага, режут и раскидывают всех, кого задели. */
export class Whirlwind extends Spell {
  ang = 0;
  tickT = 0;

  points(): { x: number; y: number }[] {
    const p = this.w.player, n = this.count(), R = this.s('orbit') * Math.sqrt(this.w.stats.areaMul);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = this.ang + (i / n) * Math.PI * 2;
      out.push({ x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R });
    }
    return out;
  }

  onTick(dt: number) {
    this.ang += dt * 2.6;
    this.tickT -= dt;
    if (this.tickT > 0) return;
    this.tickT = 0.2;
    const r = this.area(), p = this.w.player, fire = !!this.flags.fire;
    const knock = 40 * windKnock(this);
    for (const pt of this.points()) {
      for (const e of this.w.query(pt.x, pt.y, r)) {
        this.w.hit(e, this.s('dps') * 0.2 * windAmp(this), 'wind', { dot: true });
        if (!e.active) continue;
        if (fire) this.w.burn(e, 8, 2);
        if (!e.boss) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; e.knockX += (dx / d) * knock; e.knockY += (dy / d) * knock; }
      }
      if (Math.random() < 0.5) this.w.fx.trail(pt.x + (Math.random() - 0.5) * r, pt.y, fire ? C.fire : WIND, 0, -30, 0.3);
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    const r = this.area(), col = this.flags.fire ? C.fire : WIND;
    for (const pt of this.points()) {
      for (let k = 0; k < 3; k++) {
        g.lineStyle(1, col, 0.5 - k * 0.12);
        g.beginPath();
        g.arc(pt.x, pt.y - k * 3, r * (1 - k * 0.25), this.ang * 3 + k, this.ang * 3 + k + 3.6);
        g.strokePath();
      }
    }
  }
}
