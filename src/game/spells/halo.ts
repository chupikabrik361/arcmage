import type Phaser from 'phaser';
import { LIGHT } from '../../data/schools';
import { Spell } from './Spell';
import { lightAmp, lightBlind } from './sun_ray';

/** Свет: нимб вокруг мага жжёт врагов внутри и понемногу лечит самого мага. */
export class Halo extends Spell {
  tickT = 0;
  rot = 0;
  onTick(dt: number) {
    this.rot += dt;
    this.tickT -= dt;
    if (this.tickT > 0) return;
    this.tickT = 0.25;
    const p = this.w.player;
    let any = false;
    for (const e of this.w.query(p.x, p.y, this.area())) {
      any = true;
      this.w.hit(e, this.s('dps') * 0.25 * lightAmp(this), 'light', { dot: true });
      if (e.active) lightBlind(this, e);
    }
    if (any) this.w.heal(this.s('heal') * 0.25, true);
  }
  draw(g: Phaser.GameObjects.Graphics) {
    const p = this.w.player, r = this.area();
    g.fillStyle(LIGHT, 0.05);
    g.fillCircle(p.x, p.y, r);
    g.lineStyle(1, LIGHT, 0.35);
    for (let i = 0; i < 8; i++) {
      const a = this.rot * 0.6 + (i * Math.PI) / 4;
      g.beginPath(); g.arc(p.x, p.y, r, a, a + 0.3); g.strokePath();
    }
  }
}
