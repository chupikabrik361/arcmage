import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class FrostRing extends Spell {
  cast(x: number, y: number, m: number) {
    const r = this.area();
    const targets = this.w.query(x, y, r);
    if (!targets.length) return false;
    this.w.fx.ring(x, y, 6, r, C.ice, 0.35, 3, 0.25);
    for (const e of targets) {
      this.w.hit(e, this.s('dmg') * m, 'cryo');
      if (e.active) this.w.freeze(e, this.s('freeze'));
    }
    this.w.fx.burst(x, y, C.ice, 10, r * 2, 0.4, true);
  }
}
