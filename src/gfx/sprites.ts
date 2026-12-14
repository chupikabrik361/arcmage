import Phaser from 'phaser';
import { BIOMES, type Biome, colorOf } from './palette';
import { T_EXTRA } from './sprites_extra';

/**
 * Все спрайты — пиксельные шаблоны. Символ = индекс палитры (0-9, a-f), '.' = прозрачный.
 * В рантайме рисуются в один атлас (одна текстура → хороший батчинг в WebGL).
 */
export const PX = 2; // один пиксель шаблона = 2 пикселя игры

const T: Record<string, string[]> = {
  mage: [
    '.....77.....',
    '....777.....',
    '...7777...4.',
    '..7747777444',
    '.77777777.4.',
    '...2222...4.',
    '...1221...4.',
    '..522225..4.',
    '.55555555.4.',
    '.55575552.4.',
    '.5557555..4.',
    '.5557555..4.',
    '.5555555..4.',
    '..1...1.....',
  ],
  zombie: [
    '..666...',
    '.61616..',
    '.66666..',
    '..616...',
    '.111116.',
    '611111..',
    '..111...',
    '..1.1...',
    '.11.11..',
  ],
  bat: [
    '7......7',
    '77.77.77',
    '7777777.',
    '.737737.',
    '..7777..',
    '...77...',
  ],
  tank: [
    '...1111...',
    '..122221..',
    '..132231..',
    '.11222211.',
    '1122222211',
    '1221221221',
    '1221221221',
    '1122222211',
    '.11222211.',
    '..122221..',
    '..11..11..',
    '.111..111.',
  ],
  shooter: [
    '..333...',
    '.33333..',
    '.30403..',
    '.33333.2',
    '33333332',
    '.33333.2',
    '.33333..',
    '.33333..',
    '.3...3..',
    '33...33.',
  ],
  charger: [
    '2........',
    '.233.....',
    '.3333333.',
    '333333333',
    '333333333',
    '.3333333.',
    '.1.1..1.1',
    '.1.1..1.1',
  ],
  slime: [
    '...6666...',
    '..666666..',
    '.66266266.',
    '.66066066.',
    '6666666666',
    '6666666666',
    '.66666666.',
    '..6.66.6..',
  ],
  slime_small: [
    '.666.',
    '62626',
    '66666',
    '.6.6.',
  ],
  summoner: [
    '...7.....',
    '..777..4.',
    '.77777.4.',
    '.74147.4.',
    '.7777774.',
    '7777777..',
    '.77177...',
    '.77177...',
    '.77777...',
    '.77777...',
    '77...77..',
  ],
  bomber: [
    '....4.',
    '...3..',
    '..00..',
    '.0000.',
    '000000',
    '0330330',
    '000000',
    '.0000.',
  ],
  shield: [
    '..111.....',
    '.11111....',
    '.14141.222',
    '..111..222',
    '.11111.222',
    '1111111222',
    '.11111.222',
    '.11111.222',
    '.1...1....',
    '11...11...',
  ],
  skeleton: [
    '.222..',
    '22222.',
    '.222..',
    '..2...',
    '22222.',
    '..2...',
    '.2.2..',
    '2...2.',
  ],
  golem: [
    '...2222...',
    '..222222..',
    '..262262..',
    '.22222222.',
    '2222222222',
    '22.2222.22',
    '22.2222.22',
    '...2222...',
    '..22..22..',
    '.222..222.',
  ],
  boss_colossus: [
    '.....11111111.....',
    '....1222222221....',
    '...122222222221...',
    '...1233222233221..',
    '...122222222221...',
    '..11222111122211..',
    '.1122222222222211.',
    '112222222222222211',
    '122211222222112221',
    '122211222222112221',
    '122211222222112221',
    '11111.12222221.111',
    '.111..12222221..11',
    '......12211221....',
    '......1221.1221...',
    '.....11221.12211..',
    '.....1111...1111..',
  ],
  boss_queen: [
    '7.......77.......7',
    '77.....7777.....77',
    '777...777777...777',
    '7777.77377377.7777',
    '77777777777777777.',
    '.777777744777777..',
    '..7777744447777...',
    '...777777777777...',
    '....7777447777....',
    '.....77777777.....',
    '......774477......',
    '.......7777.......',
    '........77........',
  ],
  boss_lich: [
    '.......4.4.4......',
    '.......44444......',
    '......222222......',
    '.....22022022.....',
    '.....22222222.....',
    '......202020......',
    '.....77777777..5..',
    '....7777777777.5..',
    '...7777722777774..',
    '...7777777777775..',
    '...7777777777..5..',
    '...7777722777..5..',
    '...7777777777..5..',
    '..777777777777.5..',
    '.77777777777777...',
    '77.77.77.77.77....',
  ],
  gem: ['.w.', 'www', 'www', '.w.'],
  gem_big: ['..w..', '.www.', 'wwwww', '.www.', '..w..'],
  coin: ['.444.', '44044', '40404', '44044', '.444.'],
  heart: ['.3.3.', '33333', '33333', '.333.', '..3..'],
  magnet: ['3...5', '3...5', '3...5', '33.55', '.355.'],
  chest: ['444444', '400004', '441144', '400004', '444444'],
  orb: ['.ww.', 'wwww', 'wwww', '.ww.'],
  orb_big: ['..ww..', '.wwww.', 'wwwwww', 'wwwwww', '.wwww.', '..ww..'],
  shard: ['wwwwww', '.wwww.'],
  lance: ['wwwwwwww', '.wwwwww.'],
  px: ['w'],
  dot: ['ww', 'ww'],
  rune: [
    '..wwwww..',
    '.w.....w.',
    'w..w.w..w',
    'w...w...w',
    'w..w.w..w',
    'w...w...w',
    '.w.....w.',
    '..wwwww..',
  ],
  rune_trap: [
    '..33333..',
    '.3.....3.',
    '3...3...3',
    '3..333..3',
    '3...3...3',
    '.3.....3.',
    '..33333..',
  ],
  rune_beacon: [
    '...4...',
    '..444..',
    '.44444.',
    '4442444',
    '.44444.',
    '..444..',
    '...4...',
  ],
  rock: ['.11.', '1111', '1111'],
  rock2: ['..11..', '.1111.', '111111', '111111'],
  grass: ['1.1', '.1.', '1.1'],
  bones: ['1..1', '.11.', '1..1'],
  crack: ['1...', '.1..', '.11.', '...1'],
};

/** Пиксельный шрифт 3×5 для цифр урона. */
const FONT_CHARS = '0123456789+-! ';
const FONT: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  '!': ['010', '010', '010', '000', '010'],
  ' ': ['000', '000', '000', '000', '000'],
};
export const FONT_KEY = 'digits';

function hex(c: number) { return '#' + c.toString(16).padStart(6, '0'); }

/** Декор земли рисуется тёмным оттенком текущей земли. */
/** Персонажи рисуются в characters.ts; старые шаблоны в атлас не попадают. */
const CHARACTER_KEYS: Record<string, true> = Object.fromEntries(['mage', 'zombie', 'bat', 'tank', 'shooter', 'charger', 'slime', 'slime_small', 'summoner', 'bomber', 'shield', 'skeleton', 'golem', 'boss_colossus', 'boss_queen', 'boss_lich'].map((k) => [k, true]));
const DECOR_KEYS = new Set(['rock', 'rock2', 'grass', 'bones', 'crack', 'tree', 'cactus', 'skull_big', 'rock_big', 'tuft']);

export function buildTextures(scene: Phaser.Scene) {
  // ---- атлас спрайтов ----
  // персонажи — в двойном разрешении (px = 1), предметы и эффекты — крупным пикселем (px = PX)
  const entries = [
    ...Object.entries(T).filter(([k]) => !(k in CHARACTER_KEYS) && !(k in T_EXTRA)).map(([k, rows]) => ({ k, rows, px: PX, decor: DECOR_KEYS.has(k) })),
    ...Object.entries(T_EXTRA).map(([k, rows]) => ({ k, rows, px: 1, decor: DECOR_KEYS.has(k) })),
  ].map((e) => ({ ...e, w: Math.max(...e.rows.map((r) => r.length)), h: e.rows.length }));
  const pad = 1;
  const atlasW = 256;
  let x = 0, y = 0, rowH = 0;
  const pos: Record<string, { x: number; y: number; w: number; h: number }> = {};
  for (const e of entries) {
    const w = e.w * e.px, h = e.h * e.px;
    if (x + w + pad > atlasW) { x = 0; y += rowH + pad; rowH = 0; }
    pos[e.k] = { x, y, w, h };
    x += w + pad; rowH = Math.max(rowH, h);
  }
  const atlasH = y + rowH + pad;
  const tex = scene.textures.createCanvas('atlas', atlasW, Phaser.Math.Pow2.GetNext(atlasH))!;
  const ctx = tex.getContext();
  for (const e of entries) {
    const p = pos[e.k];
    const rows = e.px === 1 ? withRim(e.rows) : e.rows;
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.') continue;
        ctx.fillStyle = hex(e.decor ? 0xffffff : colorOf(ch)); // декор перекрашивается tint'ом под биом
        ctx.fillRect(p.x + rx * e.px, p.y + ry * e.px, e.px, e.px);
      }
    });
    tex.add(e.k, 0, p.x, p.y, p.w, p.h);
  }
  tex.refresh();

  // ---- земля: процедурный тайл 64×64 на каждый биом, почти однотонный, без сетки плит ----
  (Object.keys(BIOMES) as Biome[]).forEach((b) => buildFloor(scene, `floor_${b}`, b));
  buildFloor(scene, 'floor', 'desert'); // меню

  // ---- виньетка: радиальное затемнение к краям экрана (растягивается под размер камеры) ----
  const vs = 256;
  const vig = scene.textures.createCanvas('vignette', vs, vs)!;
  const vc = vig.getContext();
  const grad = vc.createRadialGradient(vs / 2, vs / 2, vs * 0.18, vs / 2, vs / 2, vs * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0.35)');
  vc.fillStyle = grad;
  vc.fillRect(0, 0, vs, vs);
  vig.refresh();

  // ---- шрифт цифр ----
  const cw = 4 * PX, ch = 6 * PX;
  const font = scene.textures.createCanvas('font', cw * FONT_CHARS.length, ch)!;
  const ftx = font.getContext();
  [...FONT_CHARS].forEach((c, i) => {
    const g = FONT[c];
    // обводка
    ftx.fillStyle = '#060608';
    g.forEach((row, ry) => [...row].forEach((v, rx) => {
      if (v === '1') ftx.fillRect(i * cw + rx * PX, ry * PX, PX * 2, PX * 2);
    }));
    ftx.fillStyle = '#d8d2c6';
    g.forEach((row, ry) => [...row].forEach((v, rx) => {
      if (v === '1') ftx.fillRect(i * cw + rx * PX, ry * PX, PX, PX);
    }));
  });
  font.refresh();
  const cfg = {
    image: 'font', width: cw, height: ch, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length,
    spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: 0,
  };
  scene.cache.bitmapFont.add(FONT_KEY, Phaser.GameObjects.RetroFont.Parse(scene, cfg as unknown as Phaser.Types.GameObjects.BitmapText.RetroFontConfig));
}

function buildFloor(scene: Phaser.Scene, key: string, biome: Biome) {
  const c = BIOMES[biome];
  const S = 128; // бесшовный тайл: все периоды делят 128
  const floor = scene.textures.createCanvas(key, S, S)!;
  const fc = floor.getContext();
  fc.fillStyle = hex(c.base);
  fc.fillRect(0, 0, S, S);
  const rnd = mulberry(1337);
  const dot = (x: number, y: number, col: number) => {
    fc.fillStyle = hex(col);
    fc.fillRect(((x % S) + S) % S, ((y % S) + S) % S, 2, 2);
  };
  // крупные пятна: чуть светлее/темнее основы
  for (let i = 0; i < 6; i++) {
    const cx = rnd() * S, cy = rnd() * S, r = 10 + rnd() * 16, col = rnd() < 0.5 ? c.spot : c.dark;
    for (let k = 0; k < r * 3; k++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
      dot(Math.round((cx + Math.cos(a) * d) / 2) * 2, Math.round((cy + Math.sin(a) * d * 0.6) / 2) * 2, col);
    }
  }
  // рябь песка: волнистые штрихи (в пустыне) или кочки (на болоте)
  const ripples = biome === 'desert' ? 14 : 6;
  for (let i = 0; i < ripples; i++) {
    const y0 = Math.floor(rnd() * S / 2) * 2, x0 = Math.floor(rnd() * S / 2) * 2, len = 14 + Math.floor(rnd() * 24);
    const ph = rnd() * Math.PI * 2;
    for (let x = 0; x < len; x += 2) {
      const y = y0 + Math.round(Math.sin(((x0 + x) / S) * Math.PI * 4 + ph) * 3 / 2) * 2;
      dot(x0 + x, y, c.dark);
      if (x % 6 === 0) dot(x0 + x, y - 2, c.spot);
    }
  }
  // мелкая крошка
  for (let i = 0; i < 70; i++) dot(Math.floor(rnd() * S / 2) * 2, Math.floor(rnd() * S / 2) * 2, rnd() < 0.5 ? c.spot : c.dark);
  floor.refresh();
}

/** Блик по краю силуэта: пиксели силуэта (0) на верхней и боковых границах красятся в контурный цвет (1). */
function withRim(rows: string[]): string[] {
  const at = (x: number, y: number) => (y < 0 || y >= rows.length ? '.' : rows[y][x] ?? '.');
  return rows.map((row, y) => [...row].map((ch, x) => {
    if (ch !== '0') return ch;
    return at(x, y - 1) === '.' || at(x - 1, y) === '.' || at(x + 1, y) === '.' ? '1' : ch;
  }).join(''));
}

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
