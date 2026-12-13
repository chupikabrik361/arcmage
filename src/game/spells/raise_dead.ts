import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell } from './Spell';

export class RaiseDead extends Spell {
  onKill(e: Enemy) {
    if (e.boss) return;
    const flaming = !!this.flags.flaming;
    const chance = this.s('chance') + (flaming ? 0.1 : 0) + this.w.stats.luck * 0.05;
    const cap = this.s('cap') + (flaming ? 4 : 0);
    if (Math.random() > chance) return;
    if (this.w.countAllies('skeleton') >= cap) return;
    const a = this.w.spawnAlly('skeleton', e.x, e.y, this.s('hp'), this.s('dmg'), 22);
    if (a) {
      a.flaming = flaming;
      this.w.fx.burst(e.x, e.y, flaming ? C.fire : C.green, 6, 40, 0.4, true);
    }
  }
}
