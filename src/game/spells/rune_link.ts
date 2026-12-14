import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import type { Rune } from '../types';
import { Spell } from './Spell';

/** Пассивка: руны в пределах range соединяются лучами, которые жгут врагов. */
export class RuneLink extends Spell {
  tickT = 0;
  pairs: [Rune, Rune][] = [];
  flick = 0;

  onTick(dt: number) {
    this.flick += dt * 20;
    const runes = this.w.runes.filter((r) => r.alive);
    const R = this.s('range') * this.w.stats.areaMul;
    this.pairs.length = 0;
    for (let i = 0; i < runes.length; i++) {
      for (let j = i + 1; j < runes.length; j++) {
        const a = runes[i], b = runes[j];
        if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= R * R) this.pairs.push([a, b]);
      }
    }
    this.tickT -= dt;
    if (this.tickT > 0) return;
    this.tickT = 0.2;
    const d = this.s('dps') * 0.2;
    for (const [a, b] of this.pairs) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (const e of this.w.query(mx, my, len / 2 + 4)) {
        if (distToSeg(e.x, e.y, a.x, a.y, b.x, b.y) <= 5 + e.r) this.w.hit(e, d, 'runes', { dot: true });
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const [a, b] of this.pairs) {
      g.lineStyle(3, C.gold, 0.2);
      g.lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(1, C.white, 0.5 + 0.3 * Math.sin(this.flick));
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
  }
}

function distToSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
