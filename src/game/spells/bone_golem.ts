import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class BoneGolem extends Spell {
  respawn = 1;

  onTick(dt: number) {
    if (this.w.countAllies('golem') >= this.s('count')) { this.respawn = this.cooldown(); return; }
    this.respawn -= dt;
    if (this.respawn > 0) return;
    const p = this.w.player;
    const a = Math.random() * Math.PI * 2;
    const g = this.w.spawnAlly('golem', p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24, this.s('hp'), this.s('dmg'), 1e9);
    if (g) this.w.fx.burst(g.x, g.y, C.green, 14, 60, 0.5);
    this.respawn = this.cooldown();
  }

  onUpgrade() {
    // обновить статы живых големов
    for (const a of this.w.allies) if (a.active && a.kind === 'golem') { a.maxHp = this.s('hp'); a.dmg = this.s('dmg'); }
  }
}
