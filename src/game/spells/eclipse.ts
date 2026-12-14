import { DARK } from '../../data/schools';
import type { Enemy } from '../types';
import { Spell, type KillInfo } from './Spell';

/** Пассивка тьмы: проклятые враги при смерти взрываются тенью и проклинают соседей. */
export class Eclipse extends Spell {
  onKill(e: Enemy, _info: KillInfo) {
    if (e.witherT <= 0) return;
    const r = this.area(), x = e.x, y = e.y, amp = e.witherAmp;
    for (const o of this.w.query(x, y, r)) {
      this.w.hit(o, this.s('dmg'), 'dark');
      if (o.active) { o.witherT = Math.max(o.witherT, 3); o.witherAmp = Math.max(o.witherAmp, amp); }
    }
    this.w.fx.ring(x, y, 2, r, DARK, 0.25, 2, 0.3);
  }
}
