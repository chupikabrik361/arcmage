import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class BloodNova extends Spell {
  cast(x: number, y: number, m: number) {
    const r = this.area();
    const targets = this.w.query(x, y, r);
    if (targets.length < 3 && !targets.some((e) => e.boss || e.elite)) return false;
    this.w.explode(x, y, r, this.s('dmg') * m, 'blood', C.blood);
    this.w.fx.burst(x, y, C.blood, 16, r * 2.5, 0.5);
  }
}
