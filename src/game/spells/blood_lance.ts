import { C } from '../../gfx/palette';
import type { FlameTrail } from './flame_trail';
import type { Enemy } from '../types';
import { Spell, type KillInfo } from './Spell';

export class BloodLance extends Spell {
  /** Кровь павших возвращается: каждое убийство магией крови немного лечит. Так школа живёт на убийствах, а не тает. */
  onKill(_e: Enemy, info: KillInfo) {
    if (info.school === 'blood') this.w.heal(this.s('drink'), true);
  }

  cast(x: number, y: number, m: number) {
    const targets = this.w.nearestN(x, y, 250, this.count());
    if (!targets.length) return false;
    const boiling = !!this.flags.boiling;
    const trail = boiling ? (this.w.spell('flame_trail') as FlameTrail | undefined) : undefined;
    targets.forEach((t, i) => {
      const a = Math.atan2(t.y - y, t.x - x) + (i ? 0.08 : 0);
      let step = 0;
      this.w.shoot({
        x, y, angle: a, speed: 300, frame: 'lance', tint: boiling ? C.fire : C.blood, r: 4,
        dmg: this.s('dmg') * m, life: 0.9, pierce: this.s('pierce'), school: 'blood', rotate: true, trail: C.blood,
        onHit: boiling ? (_p, e) => this.w.burn(e, 10, 3) : undefined,
        onStep: trail ? (p, dt) => { step -= dt; if (step <= 0) { step = 0.05; trail.addPatch(p.x, p.y, 0.8); } } : undefined,
      });
    });
  }
}
