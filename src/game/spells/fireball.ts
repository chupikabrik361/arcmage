import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class Fireball extends Spell {
  cast(x: number, y: number, m: number) {
    const n = this.count();
    const targets = this.w.nearestN(x, y, 230, n);
    if (!targets.length) return false;
    for (let i = 0; i < n; i++) {
      const t = targets[i % targets.length];
      const a = Math.atan2(t.y - y, t.x - x) + (i >= targets.length ? (Math.random() - 0.5) * 0.6 : 0);
      const dmg = this.s('dmg') * m, r = this.area(), burn = this.s('burn');
      this.w.shoot({
        x, y, angle: a, speed: 150, frame: 'orb_big', tint: C.fire, r: 5, dmg: 0, life: 1.6, pierce: 1, school: 'pyro',
        trail: C.amber,
        onEnd: (p) => this.w.explode(p.x, p.y, r, dmg, 'pyro', C.fire, { burnDps: burn, burnT: 3 }),
      });
    }
  }
}
