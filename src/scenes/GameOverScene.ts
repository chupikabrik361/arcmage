import { RES } from '../gfx/render';
import Phaser from 'phaser';
import { ACHIEVEMENTS } from '../data/achievements';
import { EVOLUTIONS } from '../data/evolutions';
import { SCHOOLS } from '../data/schools';
import { SPELL_BY_ID } from '../data/spells';
import { platform } from '../platform';
import type { RunResult } from '../save/SaveRepository';
import { btn, clearUI, fmtTime, h, hex, uiRoot } from '../ui/dom';

export class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  create(data: { result: RunResult; newAch: string[]; achReward: number; cheated?: boolean }) {
    platform.setClosingConfirmation(false);
    const { result: r, newAch, achReward } = data;
    const W = this.scale.width, H = this.scale.height;
    this.add.tileSprite(0, 0, W, H, 'floor').setOrigin(0).setTileScale(RES).setAlpha(0.6);
    this.add.image(W * 0.5, H * 0.9, 'atlas', 'skull_big').setScale(3 * RES).setTint(0x2a2419).setAlpha(0.8);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(W, H);
    clearUI();
    const stat = (v: string | number, l: string) => h('div', { class: 'stat' }, h('b', null, String(v)), h('span', null, l));
    uiRoot().append(h('div', { class: 'screen center' },
      h('div', { class: 'title', style: { fontSize: '28px' } }, 'ТЫ ПАЛ'),
      h('div', { class: 'subtitle' }, SCHOOLS[r.school].name),
      h('div', { class: 'stats-grid' },
        stat(fmtTime(r.time), 'время'), stat(r.kills, 'убийств'),
        stat(r.level, 'уровень'), stat(r.bosses, 'боссов')),
      data.cheated ? h('div', { class: 'subtitle' }, 'Отладка: рекорды и достижения не засчитаны') : null,
      h('div', { class: 'essence' }, `+${r.essence} эссенции${achReward ? ` (+${achReward} за достижения)` : ''}`),
      newAch.length ? h('div', { class: 'list' }, ...newAch.map((id) => {
        const a = ACHIEVEMENTS.find((x) => x.id === id)!;
        return h('div', { class: 'item done' }, h('div', { class: 'icon' }, '★'), h('div', { class: 'grow' }, h('div', { class: 'name' }, a.name), h('div', { class: 'desc' }, a.desc)));
      })) : null,
      h('div', { class: 'h2' }, 'Билд'),
      h('div', { class: 'list' },
        ...r.build.map((b) => {
          const cfg = SPELL_BY_ID[b.id];
          return h('div', { class: 'item', style: { '--c': hex(SCHOOLS[cfg.school].color) } }, h('div', { class: 'grow' }, h('div', { class: 'name' }, `${cfg.name} — ${b.level}`)));
        }),
        ...r.evolutions.map((id) => h('div', { class: 'item done' }, h('div', { class: 'grow' }, h('div', { class: 'name' }, `✦ ${EVOLUTIONS.find((e) => e.id === id)?.name}`))))),
      h('div', { class: 'row' },
        btn('Ещё раз', () => { clearUI(); this.scene.start('Game', { school: r.school }); }, 'btn gold'),
        btn('В меню', () => { clearUI(); this.scene.start('Menu'); }, 'btn secondary')),
    ));
  }
}
