import { C } from '../../gfx/palette';
import type { Enemy } from '../types';
import { Spell } from './Spell';

/** Общая функция цепной молнии (используется и тесла-рунами). */
export function chainLightning(w: import('../../scenes/GameScene').GameScene, x: number, y: number, first: Enemy, jumps: number, dmg: number, color = C.zap) {
  const hit: Enemy[] = [];
  let cur: Enemy | null = first;
  let px = x, py = y;
  for (let j = 0; j <= jumps && cur; j++) {
    w.fx.lightning(px, py, cur.x, cur.y, color);
    hit.push(cur);
    px = cur.x; py = cur.y;
    w.hit(cur, dmg, 'electro');
    cur = w.nearest(px, py, 70, (e) => hit.includes(e));
  }
}

export class ChainLightning extends Spell {
  cast(x: number, y: number, m: number) {
    const bolts = this.s('bolts');
    const firsts = this.w.nearestN(x, y, 160, bolts);
    if (!firsts.length) return false;
    for (const f of firsts) chainLightning(this.w, x, y - 6, f, this.s('jumps') + this.w.stats.projBonus, this.s('dmg') * m);
  }
}
