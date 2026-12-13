import Phaser from 'phaser';
import { PALETTE } from './palette';

/**
 * Все спрайты — пиксельные шаблоны. Символ = индекс палитры (0-9, a-f), '.' = прозрачный.
 * В рантайме рисуются в один атлас (одна текстура → хороший батчинг в WebGL).
 */
export const PX = 2; // один пиксель шаблона = 2 пикселя игры

const T: Record<string, string[]> = {
  mage: [
    '.....cc.....',
    '....ccc.....',
    '...cccc...f.',
    '..ccbcccc8f8',
    '.cccccccc.f.',
    '...5555...f.',
    '...3553...f.',
    '..a5555a..f.',
    '.aaaaaaaa.f.',
    '.aaacaaa5.f.',
    '.aaacaaa..f.',
    '.aaacaaa..f.',
    '.aaaaaaa..f.',
    '..3...3.....',
  ],
  zombie: [
    '..ddd...',
    '.d4d4d..',
    '.ddddd..',
    '..d3d...',
    '.33333d.',
    'd33333..',
    '..333...',
    '..3.3...',
    '.33.33..',
  ],
  bat: [
    'c......c',
    'cc.cc.cc',
    'ccccccc.',
    '.c7cc7c.',
    '..cccc..',
    '...cc...',
  ],
  tank: [
    '...4444...',
    '..455554..',
    '..475574..',
    '.44555544.',
    '4455555544',
    '4554554554',
    '4554554554',
    '4455555544',
    '.44555544.',
    '..455554..',
    '..44..44..',
    '.444..444.',
  ],
  shooter: [
    '..eee...',
    '.eeeee..',
    '.e080e..',
    '.eeeee.5',
    'eeeeeee5',
    '.eeeee.5',
    '.eeeee..',
    '.eeeee..',
    '.e...e..',
    'ee...ee.',
  ],
  charger: [
    '5........',
    '.5ee.....',
    '.eeeeeee.',
    'e7eeeeeee',
    'eeeeeeeee',
    '.eeeeeee.',
    '.4.4..4.4',
    '.4.4..4.4',
  ],
  slime: [
    '...dddd...',
    '..dddddd..',
    '.dd6dd6dd.',
    '.dd0dd0dd.',
    'dddddddddd',
    'dddddddddd',
    '.dddddddd.',
    '..d.dd.d..',
  ],
  slime_small: [
    '.ddd.',
    'd6d6d',
    'ddddd',
    '.d.d.',
  ],
  summoner: [
    '...c.....',
    '..ccc..f.',
    '.ccccc.f.',
    '.cb3bc.f.',
    '.ccccccf.',
    'ccccccc..',
    '.cc3cc...',
    '.cc3cc...',
    '.ccccc...',
    '.ccccc...',
    'cc...cc..',
  ],
  bomber: [
    '....8.',
    '...7..',
    '..00..',
    '.0000.',
    '000000',
    '0770770',
    '000000',
    '.0000.',
  ],
  shield: [
    '..444.....',
    '.44444....',
    '.4b4b4.555',
    '..444..565',
    '.33333.565',
    '3333333565',
    '.33333.565',
    '.33333.555',
    '.3...3....',
    '33...33...',
  ],
  skeleton: [
    '.555..',
    '56565.',
    '.555..',
    '..5...',
    '55555.',
    '..5...',
    '.5.5..',
    '5...5.',
  ],
  golem: [
    '...5555...',
    '..555555..',
    '..5d55d5..',
    '.55555555.',
    '5555555555',
    '55.5555.55',
    '55.5555.55',
    '...5555...',
    '..55..55..',
    '.555..555.',
  ],
  boss_colossus: [
    '.....44444444.....',
    '....4555555554....',
    '...455555555554...',
    '...4577555577554..',
    '...455555555554...',
    '..44555444455544..',
    '.4455555555555544.',
    '445555555555555544',
    '455544555555445554',
    '455544555555445554',
    '455544555555445554',
    '44444.45555554.444',
    '.444..45555554..44',
    '......45544554....',
    '......4554.4554...',
    '.....44554.45544..',
    '.....4444...4444..',
  ],
  boss_queen: [
    'c.......cc.......c',
    'cc.....cccc.....cc',
    'ccc...cccccc...ccc',
    'cccc.cc7cc7cc.cccc',
    'ccccccccccccccccc.',
    '.cccccccbbcccccc..',
    '..ccccc8888cccc...',
    '...cccccccccccc...',
    '....cccc88cccc....',
    '.....cccccccc.....',
    '......cc88cc......',
    '.......cccc.......',
    '........cc........',
  ],
  boss_lich: [
    '.......f.f.f......',
    '.......fffff......',
    '......666666......',
    '.....66066066.....',
    '.....66666666.....',
    '......606060......',
    '.....cccccccc..9..',
    '....cccccccccc.9..',
    '...ccccc66cccccf..',
    '...cccccccccccc9..',
    '...cccccccccc..9..',
    '...ccccc66ccc..9..',
    '...cccccccccc..9..',
    '..cccccccccccc.9..',
    '.cccccccccccccc...',
    'cc.cc.cc.cc.cc....',
  ],
  gem: ['.6.', '666', '666', '.6.'],
  gem_big: ['..6..', '.666.', '66666', '.666.', '..6..'],
  coin: ['.888.', '8f8f8', '8ff88', '8f8f8', '.888.'],
  heart: ['.e.e.', 'eeeee', 'eeeee', '.eee.', '..e..'],
  magnet: ['e...a', 'e...a', 'e...a', 'ee.aa', '.eaa.'],
  chest: ['ffffff', 'f8888f', 'ffbbff', 'f8888f', 'ffffff'],
  orb: ['.66.', '6666', '6666', '.66.'],
  orb_big: ['..66..', '.6666.', '666666', '666666', '.6666.', '..66..'],
  shard: ['666666', '.6666.'],
  lance: ['66666666', '.666666.'],
  px: ['6'],
  dot: ['66', '66'],
  rune: [
    '..fffff..',
    '.f.....f.',
    'f..f.f..f',
    'f...f...f',
    'f..f.f..f',
    'f...f...f',
    '.f.....f.',
    '..fffff..',
  ],
  rune_trap: [
    '..eeeee..',
    '.e.....e.',
    'e...e...e',
    'e..eee..e',
    'e...e...e',
    '.e.....e.',
    '..eeeee..',
  ],
  rune_beacon: [
    '...f...',
    '..fbf..',
    '.fbbbf.',
    'fbb6bbf',
    '.fbbbf.',
    '..fbf..',
    '...f...',
  ],
  rock: ['.33.', '3443', '3333'],
  rock2: ['..33..', '.3443.', '334443', '333333'],
  grass: ['3.3', '.3.', '3.3'],
  bones: ['5..5', '.55.', '5..5'],
  crack: ['2...', '.2..', '.22.', '...2'],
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

export function buildTextures(scene: Phaser.Scene) {
  // ---- атлас спрайтов ----
  const entries = Object.entries(T).map(([k, rows]) => {
    const w = Math.max(...rows.map((r) => r.length));
    return { k, rows, w, h: rows.length };
  });
  const pad = 1;
  const atlasW = 256;
  let x = 0, y = 0, rowH = 0;
  const pos: Record<string, { x: number; y: number; w: number; h: number }> = {};
  for (const e of entries) {
    const w = e.w * PX, h = e.h * PX;
    if (x + w + pad > atlasW) { x = 0; y += rowH + pad; rowH = 0; }
    pos[e.k] = { x, y, w, h };
    x += w + pad; rowH = Math.max(rowH, h);
  }
  const atlasH = y + rowH + pad;
  const tex = scene.textures.createCanvas('atlas', atlasW, Phaser.Math.Pow2.GetNext(atlasH))!;
  const ctx = tex.getContext();
  for (const e of entries) {
    const p = pos[e.k];
    e.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.') continue;
        ctx.fillStyle = hex(PALETTE[parseInt(ch, 16)]);
        ctx.fillRect(p.x + rx * PX, p.y + ry * PX, PX, PX);
      }
    });
    tex.add(e.k, 0, p.x, p.y, p.w, p.h);
  }
  tex.refresh();

  // ---- пол: процедурный тайл 64×64 — почти однотонный, редкие пятна, без сетки плит ----
  const floor = scene.textures.createCanvas('floor', 64, 64)!;
  const fc = floor.getContext();
  fc.fillStyle = hex(PALETTE[1]);
  fc.fillRect(0, 0, 64, 64);
  const rnd = mulberry(1337);
  for (let i = 0; i < 22; i++) {
    fc.fillStyle = hex(rnd() < 0.6 ? PALETTE[2] : PALETTE[0]);
    fc.fillRect(Math.floor(rnd() * 32) * 2, Math.floor(rnd() * 32) * 2, 2, 2);
  }
  floor.refresh();

  // ---- виньетка: радиальное затемнение к краям экрана (растягивается под размер камеры) ----
  const vs = 256;
  const vig = scene.textures.createCanvas('vignette', vs, vs)!;
  const vc = vig.getContext();
  const grad = vc.createRadialGradient(vs / 2, vs / 2, vs * 0.18, vs / 2, vs / 2, vs * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0.92)');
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
    ftx.fillStyle = '#060609';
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
