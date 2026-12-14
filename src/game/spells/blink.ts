import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell } from './Spell';

export class Blink extends Spell {
  cooldown() { return super.cooldown() * (this.flags.loop ? 0.5 : 1); }

  cast() {
    const p = this.w.player;
    if (!p.moving) {
      // стоя на месте: разряд вокруг мага вместо прыжка
      if (!this.w.nearest(p.x, p.y, 60)) return false;
      this.w.explode(p.x, p.y, 56 * this.w.stats.areaMul, this.s('dmg') * 1.2, 'electro', C.zap);
      this.w.fx.burst(p.x, p.y, C.zap, 12, 80, 0.3, true);
      return;
    }
    const dist = this.s('dist') * Math.sqrt(this.w.stats.areaMul);
    const sx = p.x, sy = p.y;
    const ex = sx + p.dirX * dist, ey = sy + p.dirY * dist;
    const hit = new Set<Enemy>();
    for (let t = 0; t <= dist; t += 10) {
      for (const e of this.w.query(sx + p.dirX * t, sy + p.dirY * t, 16)) hit.add(e);
    }
    for (const e of hit) this.w.hit(e, this.s('dmg'), 'electro');
    // разряд в точке старта: бьёт тех, кто гнался за магом (обычно толпа сзади, а не впереди)
    this.w.explode(sx, sy, 48 * this.w.stats.areaMul, this.s('dmg'), 'electro', C.zap);
    this.w.fx.lightning(sx, sy, ex, ey, C.zap, 0.25, 3);
    this.w.fx.burst(sx, sy, C.zap, 8, 60, 0.3, true);
    this.w.teleportPlayer(ex, ey, 0.3);
    this.w.fx.burst(ex, ey, C.zap, 8, 60, 0.3, true);
    if (this.flags.loop) {
      this.w.telegraph({
        kind: 'circle', x: sx, y: sy, r: 40, dur: 1, friendly: true,
        onFire: () => this.w.explode(sx, sy, 40 * this.w.stats.areaMul, 50, 'chrono', C.purple),
      });
    }
  }
}
