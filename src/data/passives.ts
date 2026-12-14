/** Общие пассивки (доступны всем школам). Значения по уровням 1..5. Тексты карточек — словами, без чисел. */
export type StatKey = 'pickup' | 'speed' | 'maxHp' | 'regen' | 'haste' | 'area' | 'multishot' | 'luck' | 'might';

export interface PassiveConfig {
  id: StatKey;
  name: string;
  icon: string;
  fmt: (v: number) => string;
  values: number[];
}

export const PASSIVES: PassiveConfig[] = [
  { id: 'might', name: 'Мощь', icon: '✊', fmt: () => 'Все заклинания бьют сильнее', values: [0.1, 0.2, 0.3, 0.4, 0.55] },
  { id: 'pickup', name: 'Притяжение', icon: '🧲', fmt: () => 'Кристаллы летят к тебе издалека', values: [0.25, 0.5, 0.75, 1.0, 1.4] },
  { id: 'speed', name: 'Лёгкие сапоги', icon: '👢', fmt: () => 'Маг двигается быстрее', values: [0.08, 0.16, 0.24, 0.32, 0.42] },
  { id: 'maxHp', name: 'Живучесть', icon: '❤', fmt: () => 'Больше здоровья', values: [20, 40, 60, 80, 110] },
  { id: 'regen', name: 'Регенерация', icon: '✚', fmt: () => 'Раны затягиваются сами', values: [0.3, 0.6, 1.0, 1.5, 2.2] },
  { id: 'haste', name: 'Спешка', icon: '⏱', fmt: () => 'Заклинания срабатывают чаще', values: [0.06, 0.12, 0.18, 0.24, 0.3] },
  { id: 'area', name: 'Размах', icon: '◎', fmt: () => 'Взрывы, ауры и волны шире', values: [0.1, 0.2, 0.3, 0.4, 0.55] },
  { id: 'multishot', name: 'Множитель', icon: '⁂', fmt: () => 'Больше снарядов у всех заклинаний', values: [1, 1, 2, 2, 3] },
  { id: 'luck', name: 'Удача', icon: '🍀', fmt: () => 'Чаще криты, монеты и сундуки', values: [0.1, 0.2, 0.3, 0.45, 0.6] },
];

export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map((p) => [p.id, p])) as Record<StatKey, PassiveConfig>;

/** Лимиты слотов в забеге. */
export const MAX_SPELLS = 6;
export const MAX_PASSIVES = 6;
