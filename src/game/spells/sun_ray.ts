import { LIGHT } from '../../data/schools';
import type { Enemy } from '../types';
import { Spell } from './Spell';

/** Свет: луч бьёт по прямой и прожигает всех на линии. */
export class SunRay extends Spell {
  cast(x: number, y: number, m: number) {
    const t = this.w.nearest(x, y, 240);
    if (!t) return false;
    const n = this.count() + (this.flags.prism ? 2 : 0);
    const base = Math.atan2(t.y - y, t.x - x);
    const len = this.s('len') * Math.sqrt(this.w.stats.areaMul);
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.5;
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      const hit = new Set<Enemy>();
      for (let s = 0; s <= len; s += 10) for (const e of this.w.query(x + Math.cos(a) * s, y + Math.sin(a) * s, 9)) hit.add(e);
      for (const e of hit) { this.w.hit(e, this.s('dmg') * m * lightAmp(this), 'light'); if (e.active) lightBlind(this, e); }
      this.w.fx.lightning(x, y, ex, ey, LIGHT, 0.16, 3);
    }
  }
}

/** Пассивка «Сияние»: урон света выше, и свет ослепляет (замедляет) врагов. */
export function lightAmp(sp: Spell) { const r = sp.w.spell('radiance'); return r ? 1 + r.s('amp') : 1; }
export function lightBlind(sp: Spell, e: Enemy) { const r = sp.w.spell('radiance'); if (r) sp.w.slow(e, r.s('slow'), 1); }
