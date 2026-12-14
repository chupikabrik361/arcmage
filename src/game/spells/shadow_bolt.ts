import { DARK } from '../../data/schools';
import { Spell } from './Spell';

/** Тьма: стрелы проклинают врага — проклятый получает больше урона от всего. */
export class ShadowBolt extends Spell {
  cast(x: number, y: number, m: number) {
    const targets = this.w.nearestN(x, y, 230, this.count());
    if (!targets.length) return false;
    targets.forEach((t, i) => {
      const a = Math.atan2(t.y - y, t.x - x) + (i % 2 ? 0.1 : -0.1) * (i ? 1 : 0);
      const curse = this.s('curse'), dur = this.s('curseT');
      this.w.shoot({
        x, y, angle: a, speed: 190, frame: 'orb', tint: DARK, r: 4, dmg: this.s('dmg') * m, life: 1.3, pierce: 1,
        school: 'dark', trail: DARK,
        onHit: (_p, e) => { e.witherT = Math.max(e.witherT, dur); e.witherAmp = Math.max(e.witherAmp, curse); },
      });
    });
  }
}
