/**
 * Палитра игры — 8 цветов. Модельки — почти чёрные силуэты; цвет остаётся только
 * на отличительных деталях (глаза, посох, руны) и в эффектах заклинаний.
 * Индексы 0-7 используются в пиксельных шаблонах спрайтов.
 */
export const PALETTE: number[] = [
  0x09090c, // 0 силуэт
  0x34343e, // 1 контур/блик силуэта, камень
  0x9a958c, // 2 кость (союзники, черепа, текст)
  0xc0452f, // 3 красный: огонь, глаза врагов
  0xc19a4c, // 4 золото/янтарь
  0x6ea3bd, // 5 лёд
  0x6f9a5a, // 6 зелень
  0x7a5aa8, // 7 фиолетовый
];

/** Земля — не цвет моделей: приглушённый средний тон, на котором чёрные силуэты читаются. */
export const BIOMES = {
  swamp: { base: 0x2b3424, spot: 0x323c2a, dark: 0x232b1d, decor: 0x1b2216 },
  desert: { base: 0x5c4e37, spot: 0x66573d, dark: 0x51442f, decor: 0x3f3524 },
};
export type Biome = keyof typeof BIOMES;

/** Земля забега: пустыня (выбор пользователя); ?biome=swamp оставлен для отладки. */
export function pickBiome(): Biome {
  const p = new URLSearchParams(location.search).get('biome');
  if (p === 'swamp' || p === 'desert') return p;
  return 'desert';
}
export const BG = 0x060608;

export const C = {
  bg: BG,
  floor: BIOMES.desert.base,
  floor2: BIOMES.desert.spot,
  stone: PALETTE[1],
  gray: 0x55555f,
  light: PALETTE[2],
  white: PALETTE[2],
  fire: PALETTE[3],
  amber: PALETTE[4],
  ice: PALETTE[5],
  blue: 0x3c6a82,
  zap: 0xcbbf63, // у электро и рун разные оттенки, чтобы школы различались
  purple: PALETTE[7],
  green: PALETTE[6],
  blood: 0x962637, // кровь отличается от огня
  gold: PALETTE[4],
  danger: 0xe0402c, // опасность: самый насыщенный цвет, чтобы телеграфы читались
};

/** Цвет символа шаблона: 0-7 — палитра, w/x — светлая/тёмная основа для спрайтов, которые перекрашиваются tint'ом. */
export function colorOf(ch: string): number {
  if (ch === 'w') return 0xffffff;
  if (ch === 'x') return 0x8c8c8c; // тень на перекрашиваемых спрайтах
  return PALETTE[parseInt(ch, 16)];
}
