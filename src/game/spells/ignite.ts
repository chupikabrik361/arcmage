import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell, type KillInfo } from './Spell';

/** Пассивка: горение распространяется при смерти. Множитель горения читается в GameScene.burn(). */
export class Ignite extends Spell {
  onKill(e: Enemy, info: KillInfo) {
    if (!info.burning) return;
    const near = this.w.nearestN(e.x, e.y, this.area(), this.s('spread'));
    for (const n of near) {
      this.w.burn(n, Math.max(e.burnDps, 4), 3, true);
      this.w.fx.lightning(e.x, e.y, n.x, n.y, C.fire, 0.12, 1);
    }
  }
}
