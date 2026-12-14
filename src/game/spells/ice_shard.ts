import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class IceShard extends Spell {
  cast(x: number, y: number, m: number) {
    const t = this.w.nearest(x, y, 240);
    if (!t) return false;
    const n = this.count();
    const base = Math.atan2(t.y - y, t.x - x);
    const spread = 0.16;
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * spread;
      const slow = this.s('slow');
      this.w.shoot({
        x, y, angle: a, speed: 230, frame: 'shard', tint: C.ice, r: 3, dmg: this.s('dmg') * m, life: 1.1,
        pierce: this.s('pierce'), school: 'cryo', rotate: true,
        onHit: (_p, e) => this.w.slow(e, slow, 1.6),
      });
    }
  }
}
