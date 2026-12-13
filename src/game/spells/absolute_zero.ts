import { C } from '../../gfx/palette';
import { Spell } from './Spell';

/** Эволюция «Абсолютный ноль»: всё на экране замирает. */
export class AbsoluteZero extends Spell {
  cast() {
    const v = this.w.cameras.main.worldView;
    let n = 0;
    for (const e of this.w.enemies) {
      if (!e.active || !v.contains(e.x, e.y)) continue;
      n++;
      this.w.hit(e, this.s('dmg'), 'cryo');
      if (e.active) this.w.freeze(e, e.boss ? this.s('freeze') * 0.4 : this.s('freeze'));
    }
    if (!n) return false;
    for (const p of this.w.projectiles) if (p.active && p.hostile) this.w.killProjectile(p);
    this.w.flash(C.ice);
    this.w.shake(0.006, 200);
  }
}
