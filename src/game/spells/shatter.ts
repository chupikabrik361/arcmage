import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell, type KillInfo } from './Spell';

/** Пассивка: бонус урона по замороженным (читается в GameScene.hit) + осколки при смерти. */
export class Shatter extends Spell {
  onKill(e: Enemy, info: KillInfo) {
    if (!info.frozen) return;
    this.w.fx.burst(e.x, e.y, C.ice, 8, 90, 0.35);
    this.w.explode(e.x, e.y, this.area(), this.s('shardDmg'), 'cryo', C.ice, { noFx: true });
  }
}
