import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell } from './Spell';
import { densestEnemy } from './pyro.helpers';

export class Meteor extends Spell {
  cast(x: number, y: number, m: number) {
    const n = this.count();
    const r = this.area(), dmg = this.s('dmg') * m;
    const used: Enemy[] = [];
    for (let i = 0; i < n; i++) {
      const t = densestEnemy(this.w, x, y, 200, r, used);
      if (!t) break;
      used.push(t);
      const tx = t.x, ty = t.y;
      this.w.telegraph({
        kind: 'circle', x: tx, y: ty, r, dur: 0.6 + i * 0.12, friendly: true,
        onFire: () => {
          this.w.explode(tx, ty, r, dmg, 'pyro', C.fire, { burnDps: dmg * 0.1, burnT: 3 });
          this.w.fx.burst(tx, ty, C.amber, 14, 110, 0.6);
          this.w.shake(0.004, 120);
        },
      });
    }
    return used.length > 0;
  }
}
