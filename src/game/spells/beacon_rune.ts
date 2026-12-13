import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import type { Rune } from '../types';
import type { IceWall } from './ice_wall';
import { Spell } from './Spell';

interface Beacon { rune: Rune; sprite: Phaser.GameObjects.Image; life: number; max: number; tick: number; }

export class BeaconRune extends Spell {
  beacons: Beacon[] = [];
  rot = 0;

  cast(x: number, y: number) {
    if (!this.w.nearest(x, y, 200)) return false;
    // ставим маяк в центр уже стоящих рун (чтобы стягивать врагов в «крепость»), иначе рядом с магом
    let cx = 0, cy = 0, n = 0;
    for (const r of this.w.runes) if (r.alive && r.kind !== 'beacon') { cx += r.x; cy += r.y; n++; }
    let bx: number, by: number;
    if (n > 0 && (cx / n - x) ** 2 + (cy / n - y) ** 2 < 200 * 200) { bx = cx / n; by = cy / n; }
    else { bx = x - this.w.player.dirX * 30; by = y - this.w.player.dirY * 30; }
    const rune = this.w.addRune(bx, by, 'beacon');
    const sprite = this.w.add.image(bx, by, 'atlas', 'rune_beacon').setDepth(4);
    const life = this.s('life');
    this.beacons.push({ rune, sprite, life, max: life, tick: 0 });
    if (this.beacons.length > 2) this.remove(this.beacons[0]);
    if (this.flags.frozen) {
      const wall = this.w.spell('ice_wall') as IceWall | undefined;
      if (wall) for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        wall.addWall(bx + Math.cos(a) * 46, by + Math.sin(a) * 46, a, 3, life);
      }
    }
  }

  remove(b: Beacon) {
    b.rune.alive = false;
    b.sprite.destroy();
    this.beacons.splice(this.beacons.indexOf(b), 1);
  }

  onTick(dt: number) {
    super.onTick(dt);
    this.rot += dt * 4;
    for (let i = this.beacons.length - 1; i >= 0; i--) {
      const b = this.beacons[i];
      b.life -= dt;
      if (b.life <= 0) { this.remove(b); continue; }
      b.tick -= dt;
      const tick = b.tick <= 0;
      if (tick) b.tick = 0.5;
      const R = this.area();
      for (const e of this.w.query(b.rune.x, b.rune.y, R)) {
        if (!e.boss) { e.pullT = 0.15; e.pullX = b.rune.x; e.pullY = b.rune.y; e.pullF = this.s('pull'); }
        if (tick) {
          this.w.hit(e, this.s('dps') * 0.5 * (this.flags.frozen ? 2 : 1), 'runes', { dot: true });
          if (this.flags.frozen && e.active && (e.x - b.rune.x) ** 2 + (e.y - b.rune.y) ** 2 < 28 * 28) this.w.freeze(e, 1);
        }
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const b of this.beacons) {
      const R = this.area();
      const k = (this.rot % 1);
      g.lineStyle(1, this.flags.frozen ? C.ice : C.gold, 0.35 * (1 - k));
      g.strokeCircle(b.rune.x, b.rune.y, R * (1 - k));
      g.lineStyle(1, C.gold, 0.15);
      g.strokeCircle(b.rune.x, b.rune.y, R);
    }
  }

  dispose() { while (this.beacons.length) this.remove(this.beacons[0]); }
}
