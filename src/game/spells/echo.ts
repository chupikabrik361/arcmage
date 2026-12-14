import { CHAR_SCALE } from '../../gfx/characters';
import type Phaser from 'phaser';
import { C } from '../../gfx/palette';
import { Spell } from './Spell';

/**
 * Эхо-копия: идёт по следу мага с задержкой (позиция из истории в GameScene)
 * и повторяет заклинания с тегом 'echo' в той же точке, где их применил маг.
 */
export class Echo extends Spell {
  ghost?: Phaser.GameObjects.Image;

  delay() { return this.s('delay'); }
  mult() { return this.s('mult'); }

  onTick() {
    if (!this.ghost) {
      this.ghost = this.w.add.image(0, 0, 'chars', 'mage_0').setScale(CHAR_SCALE).setTintFill(C.purple).setAlpha(0.3).setDepth(11);
    }
    const pos = this.w.historyAt(this.delay());
    this.ghost.setPosition(Math.round(pos.x), Math.round(pos.y));
    this.ghost.setFlipX(pos.flip);
  }

  dispose() { this.ghost?.destroy(); }
}
