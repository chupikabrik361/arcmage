import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

interface Wall { pts: number[]; life: number; max: number; }
const SEG = 10;
const SEG_R = 6;

export class IceWall extends Spell {
  walls: Wall[] = [];
  tickT = 0;

  /** Поставить стену с центром (cx,cy), перпендикулярно направлению ang. Используется и эволюцией «Ледяная крепость». */
  addWall(cx: number, cy: number, ang: number, segs: number, life: number) {
    const px = -Math.sin(ang), py = Math.cos(ang);
    const pts: number[] = [];
    for (let i = 0; i < segs; i++) {
      const o = (i - (segs - 1) / 2) * SEG;
      pts.push(cx + px * o, cy + py * o);
    }
    this.walls.push({ pts, life, max: life });
    if (this.walls.length > 12) this.walls.shift();
    for (let i = 0; i < pts.length; i += 2) this.w.fx.burst(pts[i], pts[i + 1], C.ice, 2, 30, 0.3, true);
  }

  cast(x: number, y: number) {
    const t = this.w.nearest(x, y, 170);
    if (!t) return false;
    const segs = Math.round(this.s('segs') * this.w.stats.areaMul);
    const a = Math.atan2(t.y - y, t.x - x);
    this.addWall(x + Math.cos(a) * 42, y + Math.sin(a) * 42, a, segs, this.s('life'));
    if (this.s('walls') > 1) {
      const t2 = this.w.nearest(x, y, 170, (e) => Math.abs(angleDiff(Math.atan2(e.y - y, e.x - x), a)) < Math.PI / 2);
      const a2 = t2 ? Math.atan2(t2.y - y, t2.x - x) : a + Math.PI;
      this.addWall(x + Math.cos(a2) * 42, y + Math.sin(a2) * 42, a2, segs, this.s('life'));
    }
  }

  onTick(dt: number) {
    super.onTick(dt);
    this.tickT -= dt;
    const tick = this.tickT <= 0;
    if (tick) this.tickT = 0.25;
    for (let wi = this.walls.length - 1; wi >= 0; wi--) {
      const wall = this.walls[wi];
      wall.life -= dt;
      if (wall.life <= 0) { this.walls.splice(wi, 1); continue; }
      for (let i = 0; i < wall.pts.length; i += 2) {
        const sx = wall.pts[i], sy = wall.pts[i + 1];
        for (const e of this.w.query(sx, sy, SEG_R)) {
          if (e.boss) continue;
          // выталкиваем врага из сегмента стены
          const dx = e.x - sx, dy = e.y - sy, d = Math.hypot(dx, dy) || 1;
          const need = SEG_R + e.r;
          e.x = sx + (dx / d) * need;
          e.y = sy + (dy / d) * need;
          if (tick) {
            this.w.hit(e, this.s('dps') * 0.25, 'cryo', { dot: true });
            if (e.active) this.w.slow(e, 0.5, 0.6);
          }
        }
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const wall of this.walls) {
      const a = Math.min(1, wall.life / 0.5);
      for (let i = 0; i < wall.pts.length; i += 2) {
        g.fillStyle(C.blue, 0.7 * a);
        g.fillRect(wall.pts[i] - SEG_R, wall.pts[i + 1] - SEG_R, SEG_R * 2, SEG_R * 2);
        g.fillStyle(C.ice, 0.9 * a);
        g.fillRect(wall.pts[i] - SEG_R + 2, wall.pts[i + 1] - SEG_R + 2, SEG_R * 2 - 4, SEG_R * 2 - 6);
      }
    }
  }
}

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
