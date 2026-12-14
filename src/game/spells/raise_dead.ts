import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell } from './Spell';

export class RaiseDead extends Spell {
  /**
   * Раз в cd секунд поднимает скелета из-под земли рядом с магом. Без этого некромант
   * в начале забега (когда убивать ещё нечем) остался бы совсем без урона.
   */
  cast() {
    const flaming = !!this.flags.flaming;
    const cap = this.s('cap') + (flaming ? 4 : 0);
    if (this.w.countAllies('skeleton') >= cap) return false;
    const p = this.w.player;
    const a0 = Math.random() * Math.PI * 2;
    const x = p.x + Math.cos(a0) * 18, y = p.y + Math.sin(a0) * 18;
    const a = this.w.spawnAlly('skeleton', x, y, this.s('skelHp'), this.s('dmg'), 22);
    if (!a) return false;
    a.flaming = flaming;
    this.w.fx.burst(x, y, flaming ? C.fire : C.green, 6, 40, 0.4, true);
  }

  onKill(e: Enemy) {
    if (e.boss) return;
    const flaming = !!this.flags.flaming;
    const chance = this.s('chance') + (flaming ? 0.1 : 0) + this.w.stats.luck * 0.05;
    const cap = this.s('cap') + (flaming ? 4 : 0);
    if (Math.random() > chance) return;
    if (this.w.countAllies('skeleton') >= cap) return;
    const a = this.w.spawnAlly('skeleton', e.x, e.y, this.s('skelHp'), this.s('dmg'), 22);
    if (a) {
      a.flaming = flaming;
      this.w.fx.burst(e.x, e.y, flaming ? C.fire : C.green, 6, 40, 0.4, true);
    }
  }
}
