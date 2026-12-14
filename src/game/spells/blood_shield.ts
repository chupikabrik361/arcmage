import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

export class BloodShield extends Spell {
  cast() {
    const p = this.w.player;
    if (p.shield > 0) return false;
    p.shield = p.shieldMax = this.s('amount');
    p.shieldBlast = this.s('blast');
    this.w.fx.ring(p.x, p.y, 20, 12, C.blood, 0.3, 2);
  }

  draw(g: Phaser.GameObjects.Graphics) {
    const p = this.w.player;
    if (p.shield <= 0) return;
    const k = p.shield / p.shieldMax;
    g.lineStyle(2, C.blood, 0.4 + 0.5 * k);
    g.strokeCircle(p.x, p.y, 13);
    g.fillStyle(C.blood, 0.12 * k);
    g.fillCircle(p.x, p.y, 13);
  }
}
