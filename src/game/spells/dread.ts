import { DARK } from '../../data/schools';
import { Spell } from './Spell';

/** Тьма: волна ужаса — ближние враги в страхе бегут от мага и получают урон. */
export class Dread extends Spell {
  cast(x: number, y: number, m: number) {
    const r = this.area();
    const targets = this.w.query(x, y, r);
    if (!targets.length) return false;
    this.w.fx.ring(x, y, r, 6, DARK, 0.35, 3, 0.25);
    for (const e of targets) {
      this.w.hit(e, this.s('dmg') * m, 'dark');
      if (!e.active || e.boss) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      e.pullT = this.s('fear'); e.pullX = e.x + (dx / d) * 400; e.pullY = e.y + (dy / d) * 400; e.pullF = 70;
      this.w.slow(e, 0.2, this.s('fear')); // собственный шаг почти встал — враг бежит прочь
    }
  }
}
