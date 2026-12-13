/** Ограниченная палитра игры (16 цветов). Индексы используются в пиксельных шаблонах спрайтов: 0-9, a-f. */
export const PALETTE: number[] = [
  0x0b0b14, // 0 почти чёрный (фон)
  0x1a1a2e, // 1 пол
  0x25253d, // 2 пол светлее
  0x3b3b5c, // 3 камень
  0x6b6b8c, // 4 серый
  0xc8c8dc, // 5 светлый
  0xffffff, // 6 белый
  0xff5a3c, // 7 огонь
  0xffb03b, // 8 янтарь
  0x6fd6ff, // 9 лёд
  0x2f7bff, // a глубокий синий
  0xfff36b, // b молния
  0x9b5bff, // c фиолетовый
  0x7dff8a, // d зелёный
  0xc2183d, // e кровь
  0xf2c14e, // f золото (руны)
];

export const C = {
  bg: PALETTE[0],
  floor: PALETTE[1],
  floor2: PALETTE[2],
  stone: PALETTE[3],
  gray: PALETTE[4],
  light: PALETTE[5],
  white: PALETTE[6],
  fire: PALETTE[7],
  amber: PALETTE[8],
  ice: PALETTE[9],
  blue: PALETTE[10],
  zap: PALETTE[11],
  purple: PALETTE[12],
  green: PALETTE[13],
  blood: PALETTE[14],
  gold: PALETTE[15],
  danger: 0xff2a2a,
};
