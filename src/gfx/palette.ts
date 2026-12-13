/** Ограниченная приглушённая палитра игры (16 цветов): тёмная, без кислотных оттенков. Индексы используются в пиксельных шаблонах спрайтов: 0-9, a-f. */
export const PALETTE: number[] = [
  0x060609, // 0 почти чёрный (фон)
  0x0d0d12, // 1 пол
  0x131319, // 2 пол светлее
  0x24242c, // 3 камень
  0x45454f, // 4 серый
  0x8e8b90, // 5 светлый (кость)
  0xcfc9bd, // 6 белый (тёплый, не чистый)
  0xc0532f, // 7 огонь
  0xbf8a3e, // 8 янтарь
  0x6ea3bd, // 9 лёд
  0x2f4a73, // a глубокий синий
  0xd2c66a, // b молния
  0x6f50a0, // c фиолетовый
  0x5f9455, // d зелёный
  0x962637, // e кровь
  0xb6964c, // f золото (руны)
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
  danger: 0xe0402c, // опасность: единственный насыщенный цвет, чтобы телеграфы читались
};
