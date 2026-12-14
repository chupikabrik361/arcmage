import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class WitherAura extends Spell {
  tickT = 0;
  rot = 0;

  radius() { return this.area() * (this.flags.feast ? 1.33 : 1); }

  onTick(dt: number) {
    this.rot += dt;
    this.tickT -= dt;
    if (this.tickT > 0) return;
    this.tickT = 0.25;
    const p = this.w.player;
    for (const e of this.w.query(p.x, p.y, this.radius())) {
      e.witherT = 0.5;
      e.witherAmp = this.s('amp');
      this.w.slow(e, this.s('slow'), 0.4);
      this.w.hit(e, this.s('dps') * 0.25 * (this.flags.feast ? 1.5 : 1), 'necro', { dot: true, lsMul: this.flags.feast ? 3 : 1 });
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    const p = this.w.player;
    const r = this.radius();
    g.fillStyle(C.green, 0.06);
    g.fillCircle(p.x, p.y, r);
    g.lineStyle(1, C.green, 0.3);
    for (let i = 0; i < 6; i++) {
      const a0 = this.rot * 0.8 + (i * Math.PI) / 3;
      g.beginPath();
      g.arc(p.x, p.y, r, a0, a0 + 0.5);
      g.strokePath();
    }
  }
}
