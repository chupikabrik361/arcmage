/** Общие пассивки (доступны всем школам). Значения по уровням 1..5. */
export type StatKey = 'pickup' | 'speed' | 'maxHp' | 'regen' | 'haste' | 'area' | 'multishot' | 'luck' | 'might';

export interface PassiveConfig {
  id: StatKey;
  name: string;
  icon: string;
  fmt: (v: number) => string;
  values: number[];
}

const pct = (v: number) => `+${Math.round(v * 100)}%`;

export const PASSIVES: PassiveConfig[] = [
  { id: 'might', name: 'Мощь', icon: '✊', fmt: (v) => `${pct(v)} к урону`, values: [0.1, 0.2, 0.3, 0.4, 0.55] },
  { id: 'pickup', name: 'Притяжение', icon: '🧲', fmt: (v) => `${pct(v)} радиус подбора`, values: [0.25, 0.5, 0.75, 1.0, 1.4] },
  { id: 'speed', name: 'Лёгкие сапоги', icon: '👢', fmt: (v) => `${pct(v)} к скорости`, values: [0.08, 0.16, 0.24, 0.32, 0.42] },
  { id: 'maxHp', name: 'Живучесть', icon: '❤', fmt: (v) => `+${v} к макс. HP`, values: [20, 40, 60, 80, 110] },
  { id: 'regen', name: 'Регенерация', icon: '✚', fmt: (v) => `${v} HP/с`, values: [0.3, 0.6, 1.0, 1.5, 2.2] },
  { id: 'haste', name: 'Спешка', icon: '⏱', fmt: (v) => `-${Math.round(v * 100)}% перезарядки`, values: [0.06, 0.12, 0.18, 0.24, 0.3] },
  { id: 'area', name: 'Размах', icon: '◎', fmt: (v) => `${pct(v)} к размеру области`, values: [0.1, 0.2, 0.3, 0.4, 0.55] },
  { id: 'multishot', name: 'Множитель', icon: '⁂', fmt: (v) => `+${v} снаряд(а)`, values: [1, 1, 2, 2, 3] },
  { id: 'luck', name: 'Удача', icon: '🍀', fmt: (v) => `${pct(v)} удачи (криты, дроп)`, values: [0.1, 0.2, 0.3, 0.45, 0.6] },
];

export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map((p) => [p.id, p])) as Record<StatKey, PassiveConfig>;

/** Лимиты слотов в забеге. */
export const MAX_SPELLS = 6;
export const MAX_PASSIVES = 6;
