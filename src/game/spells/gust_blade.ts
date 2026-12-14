import { WIND } from '../../data/schools';
import { Spell } from './Spell';

/** Ветер: широкий серп, пробивает толпу и отбрасывает её назад. */
export class GustBlade extends Spell {
  cast(x: number, y: number, m: number) {
    const t = this.w.nearest(x, y, 230);
    if (!t) return false;
    const n = this.count();
    const base = Math.atan2(t.y - y, t.x - x);
    const knock = this.s('knock') * windKnock(this);
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.35;
      this.w.shoot({
        x, y, angle: a, speed: 220, frame: 'lance', tint: WIND, r: 6, dmg: this.s('dmg') * m * windAmp(this), life: 1.0,
        pierce: this.s('pierce'), school: 'wind', rotate: true, trail: WIND,
        onHit: (_p, e) => { if (!e.boss) { e.knockX += Math.cos(a) * knock; e.knockY += Math.sin(a) * knock; } },
      });
    }
  }
}

/** Пассивка «Буревестник» усиливает урон и отбрасывание всех заклинаний ветра. */
export function windAmp(sp: Spell) { const t = sp.w.spell('storm_herald'); return t ? 1 + t.s('amp') : 1; }
export function windKnock(sp: Spell) { const t = sp.w.spell('storm_herald'); return t ? 1 + t.s('knock') : 1; }
