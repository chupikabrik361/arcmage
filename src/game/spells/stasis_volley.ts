import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class StasisVolley extends Spell {
  cast(x: number, y: number, m: number) {
    if (!this.w.nearest(x, y, 260)) return false;
    const n = this.count();
    const hold = this.s('hold');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const rr = 16 + (i % 2) * 8;
      this.w.shoot({
        x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, angle: a, speed: 0, frame: 'orb', tint: C.purple, r: 4,
        dmg: this.s('dmg') * m, life: hold + 1.4, pierce: 2, school: 'chrono',
        // застывший снаряд: висит hold секунд (чуть вразнобой), потом летит в ближайшего врага
        hold: hold + i * 0.03, launchSpeed: 260, trail: C.purple,
      });
    }
  }
}
