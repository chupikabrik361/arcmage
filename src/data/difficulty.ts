/**
 * Кривые сложности. t — секунды забега, threat — уровень угрозы (сколько боссов убито).
 * Меняйте цифры здесь, логика спавна их только читает.
 */
const m = (t: number) => t / 60;

export const DIFFICULTY = {
  /** Сколько врагов должно быть живо одновременно (спавнер добирает до этого числа). */
  targetAlive: (t: number, threat: number) => Math.min(380, Math.floor((12 + 7 * m(t) + 0.7 * m(t) ** 2) * (1 + 0.15 * threat))),
  /** Сколько врагов максимум спавним в секунду. */
  spawnPerSec: (t: number, threat: number) => (3 + 1.6 * m(t)) * (1 + 0.15 * threat),
  hpMul: (t: number, threat: number) => (1 + 0.12 * m(t) + 0.018 * m(t) ** 2) * (1 + 0.3 * threat),
  dmgMul: (t: number, threat: number) => (1 + 0.06 * m(t)) * (1 + 0.15 * threat),
  speedMul: (t: number, threat: number) => Math.min(1.45, (1 + 0.012 * m(t)) * (1 + 0.04 * threat)),
  /** Рой — группа летучих мышей, раз в N секунд. */
  swarmEvery: 9,
  maxEnemies: 420,
  eliteEvery: 120,
  eliteCount: (t: number) => 3 + Math.floor(m(t) / 2),
  bossEvery: 300,
  /** Сколько опыта до следующего уровня. */
  xpToNext: (level: number) => Math.floor(5 + level * 5 + Math.pow(level, 1.8) * 0.6),
};

export const PLAYER_BASE = {
  hp: 120,
  speed: 72,
  radius: 6,
  pickup: 50,
  iframes: 0.6,
  rerolls: 1,
  choices: 3,
  /** Маг растёт сам по себе: каждый уровень после первого даёт столько урона ко всем заклинаниям. */
  dmgPerLevel: 0.04,
  /** Когда мага ударили, враги ближе repelR отлетают (сила repelForce). */
  repelR: 34,
  repelForce: 170,
};

/**
 * Веса карточек при повышении уровня. Почти все карточки — про заклинания: пассивки выпадают редко.
 * Улучшения уже взятого выпадают заметно чаще новых заклинаний,
 * иначе билд размазывается и маг не растёт. Плюс хотя бы одна карточка — улучшение взятого (если есть что улучшать).
 */
export const CARD_WEIGHTS = {
  spellUpgrade: 4,
  spellNewOwnSchool: 1.3,
  spellNewOtherSchool: 0.35,
  passiveUpgrade: 0.7,
  passiveNew: 0.3,
  evolution: 6,
};

export const DROPS = {
  /** Кристаллы ближе driftR сами ползут к магу со скоростью driftSpeed. */
  driftR: 230,
  driftSpeed: 45,
  coinChance: 0.015,
  heartChance: 0.004,
  magnetChance: 0.0015,
  heal: 25,
  /** Если кристаллов больше — дальние сливаются в один крупный. */
  maxGems: 220,
};

/** Расчёт эссенции по итогам забега. */
export const ESSENCE = {
  perMinute: 8,
  perKill: 0.05,
  perBoss: 50,
  perCoin: 1,
};
