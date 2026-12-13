import type Phaser from 'phaser';
import type { EnemyDef, EliteMod } from '../data/enemies';
import type { School } from '../data/schools';

export interface Enemy {
  id: number;
  active: boolean;
  def: EnemyDef;
  sprite: Phaser.GameObjects.Image;
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  hp: number; maxHp: number;
  speed: number; dmg: number; xp: number;
  // статусы
  slowT: number; slowMul: number;
  freezeT: number;
  burnT: number; burnDps: number; burnTick: number;
  witherT: number; witherAmp: number;
  timeSlowT: number; timeSlowMul: number;
  pullT: number; pullX: number; pullY: number; pullF: number;
  flashT: number; tintCache: number;
  elite: EliteMod | null;
  boss: boolean;
  // машина состояний поведения
  st: number; phase: number; ax: number; ay: number; atk: number;
  face: number;
  knockX: number; knockY: number;
}

export interface Ally {
  active: boolean;
  kind: 'skeleton' | 'golem';
  sprite: Phaser.GameObjects.Image;
  x: number; y: number; r: number;
  hp: number; maxHp: number; dmg: number;
  life: number; atkT: number; hurtT: number;
  flaming: boolean;
}

export interface Projectile {
  active: boolean;
  hostile: boolean;
  sprite: Phaser.GameObjects.Image;
  x: number; y: number; vx: number; vy: number;
  r: number; dmg: number; life: number; pierce: number;
  school: School | null;
  hits: number[];
  /** Сколько секунд снаряд висит неподвижно (стазис). */
  hold: number;
  /** Цель для запуска после стазиса. */
  launchSpeed: number;
  rotate: boolean;
  onHit?: (p: Projectile, e: Enemy) => void;
  onEnd?: (p: Projectile) => void;
  /** Снаряд можно заблокировать щитом. */
  blockable: boolean;
  timeSlow: number;
  /** Цвет частиц-шлейфа (0 — без шлейфа). */
  trail: number;
  onStep?: (p: Projectile, dt: number) => void;
}

export interface Gem {
  active: boolean;
  sprite: Phaser.GameObjects.Image;
  x: number; y: number;
  value: number;
  kind: 'xp' | 'coin' | 'heart' | 'magnet' | 'chest';
  magnet: boolean; v: number;
}

export interface Telegraph {
  kind: 'circle' | 'line';
  /** Если вернёт false — телеграф отменяется (например, бомбер умер до взрыва). */
  alive?: () => boolean;
  x: number; y: number; r: number;
  x2: number; y2: number; w: number;
  t: number; dur: number;
  friendly: boolean;
  onFire: () => void;
}

export interface Rune {
  alive: boolean;
  x: number; y: number;
  kind: 'turret' | 'trap' | 'beacon';
}

export interface Corpse { x: number; y: number; t: number; }

export interface PlayerState {
  x: number; y: number; r: number;
  hp: number; maxHp: number;
  vx: number; vy: number;
  dirX: number; dirY: number;
  moving: boolean;
  /** Пройденное за кадр расстояние (для статического заряда). */
  moved: number;
  hurtT: number;
  speed: number;
  invuln: number;
  shield: number; shieldMax: number; shieldBlast: number;
  level: number; xp: number; xpNext: number;
}

export interface RunStats {
  damageMul: number;
  cdMul: number;
  areaMul: number;
  projBonus: number;
  speedMul: number;
  maxHpBonus: number;
  regen: number;
  pickupMul: number;
  luck: number;
  xpMul: number;
}
