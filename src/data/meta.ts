/** Постоянные апгрейды магазина (между забегами). */
export interface MetaUpgrade {
  id: string;
  name: string;
  desc: (lvl: number) => string;
  max: number;
  cost: (lvl: number) => number;
}

const grow = (base: number, k = 1.5) => (lvl: number) => Math.round(base * Math.pow(k, lvl));

export const META_UPGRADES: MetaUpgrade[] = [
  { id: 'hp', name: 'Крепкое тело', desc: (l) => `+${l * 10} к стартовому HP`, max: 5, cost: grow(40) },
  { id: 'dmg', name: 'Тайное знание', desc: (l) => `+${l * 5}% к урону`, max: 5, cost: grow(60) },
  { id: 'area', name: 'Широкий жест', desc: (l) => `+${l * 6}% к размеру области`, max: 3, cost: grow(50) },
  { id: 'xp', name: 'Мудрость', desc: (l) => `+${l * 6}% к опыту`, max: 5, cost: grow(50) },
  { id: 'magnet', name: 'Магнетизм', desc: (l) => `+${l * 15}% к радиусу подбора`, max: 3, cost: grow(35) },
  { id: 'greed', name: 'Алчность', desc: (l) => `+${l * 10}% эссенции за забег`, max: 5, cost: grow(70) },
  { id: 'reroll', name: 'Переигровка', desc: (l) => `+${l} реролл(а) за забег`, max: 3, cost: grow(90, 1.8) },
  { id: 'revive', name: 'Второй шанс', desc: (l) => (l ? 'Одно воскрешение за забег' : 'Воскрешение раз за забег'), max: 1, cost: () => 600 },
  { id: 'choices', name: 'Широкий выбор', desc: () => '4 карточки на выбор вместо 3', max: 1, cost: () => 800 },
];

export const META_BY_ID = Object.fromEntries(META_UPGRADES.map((u) => [u.id, u]));
