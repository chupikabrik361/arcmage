import { LIGHT } from '../../data/schools';
import type { Enemy } from '../types';
import { Spell } from './Spell';
import { lightAmp, lightBlind } from './sun_ray';

/** Свет: столпы света падают на врагов вокруг после короткого знамения. */
export class Smite extends Spell {
  cast(x: number, y: number, m: number) {
    const targets = this.w.query(x, y, 200).filter((e) => e.active);
    if (!targets.length) return false;
    const n = this.count();
    const used = new Set<Enemy>();
    for (let i = 0; i < n && used.size < targets.length; i++) {
      // в первую очередь по элите и боссу
      let t = targets.find((e) => (e.elite || e.boss) && !used.has(e));
      if (!t) t = targets[(Math.random() * targets.length) | 0];
      if (used.has(t)) continue;
      used.add(t);
      const tx = t.x, ty = t.y, r = this.area(), dmg = this.s('dmg') * m * lightAmp(this);
      this.w.telegraph({ kind: 'circle', x: tx, y: ty, r, dur: 0.45 + i * 0.06, friendly: true, onFire: () => {
        for (const e of this.w.query(tx, ty, r)) { this.w.hit(e, dmg, 'light'); if (e.active) lightBlind(this, e); }
        this.w.fx.lightning(tx, ty - 120, tx, ty, LIGHT, 0.2, 4);
        this.w.fx.ring(tx, ty, 2, r, LIGHT, 0.3, 2, 0.3);
      } });
    }
  }
}
