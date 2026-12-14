import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class Rewind extends Spell {
  cd = 0;
  onTick(dt: number) {
    this.cd -= dt;
    const p = this.w.player;
    if (this.cd > 0 || p.hp > p.maxHp * this.s('threshold')) return;
    const past = this.w.historyAt(3);
    if (past.hp <= p.hp + 1) return; // откатываться некуда
    this.w.fx.ring(p.x, p.y, 20, 2, C.purple, 0.3, 2);
    this.w.fx.lightning(p.x, p.y, past.x, past.y, C.purple, 0.4, 2);
    this.w.teleportPlayer(past.x, past.y, 1.0);
    p.hp = Math.min(p.maxHp, Math.max(p.hp, past.hp));
    this.w.explode(past.x, past.y, 60 * this.w.stats.areaMul, this.s('dmg'), 'chrono', C.purple);
    this.w.flash(C.purple);
    this.cd = this.s('cd') * this.w.stats.cdMul * (this.flags.loop ? 0.5 : 1);
  }
}
