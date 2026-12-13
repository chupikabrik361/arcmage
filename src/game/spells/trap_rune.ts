import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import type { Rune } from '../types';
import { Spell } from './Spell';

interface Trap { rune: Rune; sprite: Phaser.GameObjects.Image; arm: number; }

export class TrapRune extends Spell {
  traps: Trap[] = [];

  cast(x: number, y: number) {
    if (this.traps.length >= this.s('max')) this.remove(this.traps[0]);
    const p = this.w.player;
    const tx = x - p.dirX * 14, ty = y - p.dirY * 14 + 4;
    const rune = this.w.addRune(tx, ty, 'trap');
    const sprite = this.w.add.image(tx, ty, 'atlas', 'rune_trap').setDepth(4).setAlpha(0.5);
    this.traps.push({ rune, sprite, arm: 0.4 });
  }

  remove(t: Trap) {
    t.rune.alive = false;
    t.sprite.destroy();
    this.traps.splice(this.traps.indexOf(t), 1);
  }

  onTick(dt: number) {
    super.onTick(dt);
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      if (t.arm > 0) { t.arm -= dt; if (t.arm <= 0) t.sprite.setAlpha(1); continue; }
      if (this.w.countIn(t.rune.x, t.rune.y, 7) === 0) continue;
      const r = this.area();
      const x = t.rune.x, y = t.rune.y;
      this.remove(t);
      this.w.fx.ring(x, y, 4, r, C.blood, 0.3, 2, 0.3);
      for (const e of this.w.query(x, y, r)) {
        this.w.hit(e, this.s('dmg'), 'runes');
        if (e.active) this.w.freeze(e, e.boss ? 0.3 : this.s('root'));
      }
      this.w.fx.burst(x, y, C.gold, 10, 80, 0.4);
    }
  }

  dispose() { while (this.traps.length) this.remove(this.traps[0]); }
}
