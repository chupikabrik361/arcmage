import type Phaser from 'phaser';
import { masteryCd } from '../../data/evolutions';
import type { SpellConfig } from '../../data/spells';
import type { GameScene } from '../../scenes/GameScene';
import type { Enemy } from '../types';

export interface KillInfo { frozen: boolean; burning: boolean; school: string | null; }

/**
 * Базовый класс заклинания.
 *  - level, cooldown — из конфига (src/data/spells.ts)
 *  - onTick(dt) — каждый кадр; по умолчанию ведёт перезарядку и вызывает cast()
 *  - cast(x, y, mult) — одно применение из точки (x,y); эхо хрономанта вызывает его же из своей позиции
 *  - onUpgrade() — после повышения уровня
 *  - flags — модификаторы от эволюций
 */
export abstract class Spell {
  level = 1;
  timer = 0.6;
  flags: Record<string, boolean> = {};

  constructor(public w: GameScene, public cfg: SpellConfig) {}

  get id() { return this.cfg.id; }
  get school() { return this.cfg.school; }

  /** Значение параметра для текущего уровня. */
  s(key: string): number {
    const a = this.cfg.stats[key];
    if (!a) return 0;
    return a[Math.min(this.level, a.length) - 1];
  }

  get hasCooldown() { return 'cd' in this.cfg.stats; }
  cooldown(): number { return this.s('cd') * this.w.stats.cdMul * (1 - masteryCd(this.w.mastery.get(this.cfg.school) || 0)); }
  /** Радиус с учётом пассивки «Размах». */
  area(key = 'radius'): number { return this.s(key) * this.w.stats.areaMul; }
  /** Количество снарядов с учётом «Множителя». */
  count(key = 'count'): number { return this.s(key) + this.w.stats.projBonus; }
  hpCost(): number { return this.flags.free || this.cfg.school !== 'blood' ? 0 : this.s('hp'); }

  onTick(dt: number) {
    if (!this.hasCooldown) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    let cost = this.hpCost();
    // нечем платить кровью — заклинание всё равно работает, но вдвое медленнее (без этого маг крови
    // на низком HP переставал убивать, не мог лечиться убийствами и медленно умирал)
    const starving = cost > 0 && this.w.player.hp <= cost + 3;
    if (starving) cost = 0;
    const p = this.w.player;
    const ok = this.cast(p.x, p.y, 1);
    if (ok === false) { this.timer = 0.15; return; }
    if (cost > 0) this.w.spendHp(cost);
    this.timer = this.cooldown() * (starving ? 2 : 1);
    if (this.cfg.tags.includes('echo')) this.w.queueEcho(this);
  }

  /** Вернуть false, если применять не на кого (перезарядка не начнётся). */
  cast(_x: number, _y: number, _mult: number): boolean | void { return false; }
  onUpgrade() {}
  draw(_g: Phaser.GameObjects.Graphics) {}
  onKill?(e: Enemy, info: KillInfo): void;
  dispose() {}
}
