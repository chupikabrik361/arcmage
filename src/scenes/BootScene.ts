import Phaser from 'phaser';
import { buildTextures } from '../gfx/sprites';
import { buildCharacters } from '../gfx/characters';
import { profile } from '../save/profile';
import type { School } from '../data/schools';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  async create() {
    buildTextures(this);
    buildCharacters(this);
    await profile.init();
    // ?autostart=pyro — сразу в забег (удобно для отладки)
    const auto = new URLSearchParams(location.search).get('autostart') as School | null;
    if (auto) this.scene.start('Game', { school: auto });
    else this.scene.start('Menu');
  }
}
