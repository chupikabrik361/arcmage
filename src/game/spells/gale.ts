import { WIND } from '../../data/schools';
import { Spell } from './Spell';
import { windAmp, windKnock } from './gust_blade';

/** Ветер: порыв во все стороны — отбрасывает толпу от мага и оглушает её. */
export class Gale extends Spell {
  cast(x: number, y: number, m: number) {
    const r = this.area();
    const targets = this.w.query(x, y, r);
    if (!targets.length) return false;
    const knock = this.s('knock') * windKnock(this);
    this.w.fx.ring(x, y, 8, r, WIND, 0.35, 3, 0.2);
    this.w.fx.burst(x, y, WIND, 14, r * 2, 0.4, true);
    for (const e of targets) {
      this.w.hit(e, this.s('dmg') * m * windAmp(this), 'wind');
      if (!e.active) continue;
      this.w.slow(e, 0.4, this.s('stun'));
      if (!e.boss) { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1; e.knockX += (dx / d) * knock; e.knockY += (dy / d) * knock; }
    }
  }
}
