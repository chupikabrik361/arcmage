import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class CorpseExplosion extends Spell {
  cast(x: number, y: number, m: number) {
    const corpses = this.w.corpses;
    const n = this.count();
    let used = 0;
    const r = this.area();
    for (let i = corpses.length - 1; i >= 0 && used < n; i--) {
      const c = corpses[i];
      if ((c.x - x) ** 2 + (c.y - y) ** 2 > 170 * 170) continue;
      corpses.splice(i, 1);
      used++;
      this.w.explode(c.x, c.y, r, this.s('dmg') * m, 'necro', C.green);
      this.w.fx.burst(c.x, c.y, C.light, 6, 70, 0.4, true);
      if (this.flags.harvest) this.w.heal(1.5);
    }
    return used > 0;
  }
}
