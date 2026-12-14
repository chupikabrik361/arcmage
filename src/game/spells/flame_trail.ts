import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

interface Patch { x: number; y: number; life: number; max: number; r: number; }

export class FlameTrail extends Spell {
  patches: Patch[] = [];
  dropT = 0;
  tickT = 0;

  addPatch(x: number, y: number, scale = 1) {
    if (this.patches.length >= 48) this.patches.shift();
    const life = this.s('life');
    this.patches.push({ x, y, life, max: life, r: this.area() * scale });
  }

  onTick(dt: number) {
    const p = this.w.player;
    this.dropT -= dt;
    if (this.dropT <= 0) {
      if (p.moving) { this.dropT = 0.14; this.addPatch(p.x, p.y + 4); }
      else {
        // стоя на месте: земля горит кольцом вокруг мага
        this.dropT = 0.2;
        const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 22;
        this.addPatch(p.x + Math.cos(a) * r, p.y + 4 + Math.sin(a) * r);
      }
    }
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const f = this.patches[i];
      f.life -= dt;
      if (f.life <= 0) { this.patches.splice(i, 1); continue; }
      if (Math.random() < dt * 6) this.w.fx.trail(f.x + (Math.random() - 0.5) * f.r, f.y, Math.random() < 0.5 ? C.fire : C.amber, 0, -25, 0.4);
    }
    this.tickT -= dt;
    if (this.tickT <= 0) {
      this.tickT = 0.25;
      const d = this.s('dps') * 0.25;
      for (const f of this.patches) {
        for (const e of this.w.query(f.x, f.y, f.r)) {
          this.w.hit(e, d, 'pyro', { dot: true });
          if (e.active) this.w.burn(e, this.s('dps') * 0.3, 2);
        }
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const f of this.patches) {
      const k = f.life / f.max;
      g.fillStyle(C.fire, 0.16 * k + 0.05);
      g.fillCircle(f.x, f.y, f.r);
      g.fillStyle(C.amber, 0.1 * k);
      g.fillCircle(f.x, f.y, f.r * 0.5);
    }
  }
}
