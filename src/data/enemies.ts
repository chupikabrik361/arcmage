/** Описания врагов. Все цифры — базовые; рост сложности применяется множителями из difficulty.ts. */
export type Behavior =
  | 'chase' | 'swarm' | 'tank' | 'shooter' | 'charger' | 'splitter'
  | 'summoner' | 'bomber' | 'shield' | 'boss';

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  behavior: Behavior;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xp: number;
  /** Секунда забега, с которой тип начинает появляться. */
  unlockAt: number;
  /** Вес при случайном выборе (0 — не спавнится сам по себе). */
  weight: number;
  /** Специфичные параметры поведения. */
  p?: Record<string, number>;
}

export const ENEMIES: Record<string, EnemyDef> = {
  zombie: { id: 'zombie', name: 'Упырь', sprite: 'zombie', behavior: 'chase', hp: 10, speed: 30, damage: 6, radius: 6, xp: 1, unlockAt: 0, weight: 10 },
  bat: { id: 'bat', name: 'Рой', sprite: 'bat', behavior: 'swarm', hp: 4, speed: 56, damage: 4, radius: 4, xp: 1, unlockAt: 20, weight: 4, p: { group: 7 } },
  shooter: { id: 'shooter', name: 'Культист-стрелок', sprite: 'shooter', behavior: 'shooter', hp: 14, speed: 30, damage: 7, radius: 6, xp: 2, unlockAt: 60, weight: 3, p: { range: 115, reload: 2.6, boltSpeed: 85 } },
  tank: { id: 'tank', name: 'Громила', sprite: 'tank', behavior: 'tank', hp: 70, speed: 19, damage: 14, radius: 10, xp: 5, unlockAt: 100, weight: 2 },
  splitter: { id: 'splitter', name: 'Слизень', sprite: 'slime', behavior: 'splitter', hp: 28, speed: 26, damage: 7, radius: 7, xp: 2, unlockAt: 130, weight: 3, p: { parts: 3 } },
  slime_small: { id: 'slime_small', name: 'Слизнёнок', sprite: 'slime_small', behavior: 'chase', hp: 7, speed: 42, damage: 4, radius: 4, xp: 1, unlockAt: 99999, weight: 0 },
  charger: { id: 'charger', name: 'Вепрь', sprite: 'charger', behavior: 'charger', hp: 26, speed: 28, damage: 12, radius: 7, xp: 3, unlockAt: 160, weight: 2, p: { windup: 0.8, dash: 190, dashTime: 0.7, range: 120 } },
  bomber: { id: 'bomber', name: 'Огнебес', sprite: 'bomber', behavior: 'bomber', hp: 8, speed: 52, damage: 18, radius: 5, xp: 1, unlockAt: 190, weight: 2, p: { fuse: 0.65, blast: 32 } },
  summoner: { id: 'summoner', name: 'Шаман роя', sprite: 'summoner', behavior: 'summoner', hp: 32, speed: 22, damage: 5, radius: 6, xp: 5, unlockAt: 220, weight: 1, p: { range: 140, every: 5, spawn: 4 } },
  shield: { id: 'shield', name: 'Щитоносец', sprite: 'shield', behavior: 'shield', hp: 36, speed: 25, damage: 8, radius: 7, xp: 4, unlockAt: 250, weight: 2, p: { arc: 1.1 } },

  // ───── Боссы ─────
  colossus: { id: 'colossus', name: 'Каменный колосс', sprite: 'boss_colossus', behavior: 'boss', hp: 900, speed: 24, damage: 25, radius: 16, xp: 150, unlockAt: 99999, weight: 0 },
  queen: { id: 'queen', name: 'Королева роя', sprite: 'boss_queen', behavior: 'boss', hp: 1150, speed: 34, damage: 22, radius: 15, xp: 200, unlockAt: 99999, weight: 0 },
  lich: { id: 'lich', name: 'Архилич', sprite: 'boss_lich', behavior: 'boss', hp: 1500, speed: 28, damage: 18, radius: 14, xp: 250, unlockAt: 99999, weight: 0 },
};

export const BOSS_ORDER = ['colossus', 'queen', 'lich'];

/** Модификаторы элит. Регенерирующих элит нет: монстры не лечатся (решение игрока). */
export type EliteMod = 'fast' | 'reflect';
export const ELITE_MODS: Record<EliteMod, { name: string; color: number }> = {
  fast: { name: 'Быстрый', color: 0xfff36b },
  reflect: { name: 'Отражающий', color: 0x6fd6ff },
};
export const ELITE = { hpMul: 4, scale: 1.5, xpMul: 10, speedMulFast: 1.6, reflectChance: 0.25 };
