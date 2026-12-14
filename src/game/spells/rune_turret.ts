import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import type { Rune } from '../types';
import { chainLightning } from './chain_lightning';
import { Spell } from './Spell';

interface Turret { rune: Rune; sprite: Phaser.GameObjects.Image; life: number; fireT: number; }

export class RuneTurret extends Spell {
  turrets: Turret[] = [];

  cast(x: number, y: number) {
    if (this.turrets.length >= this.s('max')) this.remove(this.turrets[0]);
    const rune = this.w.addRune(x, y + 4, 'turret');
    const sprite = this.w.add.image(x, y + 4, 'atlas', 'rune').setDepth(4).setTint(this.flags.tesla ? C.zap : C.gold);
    this.turrets.push({ rune, sprite, life: this.s('life'), fireT: 0.3 });
    this.w.fx.ring(x, y + 4, 2, 14, C.gold, 0.3, 1);
  }

  remove(t: Turret) {
    t.rune.alive = false;
    t.sprite.destroy();
    this.turrets.splice(this.turrets.indexOf(t), 1);
  }

  onTick(dt: number) {
    super.onTick(dt);
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      if (t.life <= 0) { this.remove(t); continue; }
      t.sprite.setAlpha(t.life < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(t.life * 8)) : 1);
      t.fireT -= dt;
      if (t.fireT > 0) continue;
      const target = this.w.nearest(t.rune.x, t.rune.y, 170);
      if (!target) { t.fireT = 0.2; continue; }
      t.fireT = this.s('rate') * this.w.stats.cdMul * (this.flags.tesla ? 1.6 : 1);
      if (this.flags.tesla) {
        chainLightning(this.w, t.rune.x, t.rune.y - 4, target, 4, this.s('dmg') * 1.5);
      } else {
        const a = Math.atan2(target.y - t.rune.y, target.x - t.rune.x);
        this.w.shoot({ x: t.rune.x, y: t.rune.y - 4, angle: a, speed: 210, frame: 'orb', tint: C.gold, r: 3, dmg: this.s('dmg'), life: 0.8, pierce: 1, school: 'runes' });
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const t of this.turrets) {
      g.fillStyle(this.flags.tesla ? C.zap : C.gold, 0.08);
      g.fillCircle(t.rune.x, t.rune.y, 10);
    }
  }

  dispose() { while (this.turrets.length) this.remove(this.turrets[0]); }
}
