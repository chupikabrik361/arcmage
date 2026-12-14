import Phaser from 'phaser';
import { PALETTE } from './palette';

/**
 * Персонажи рисуются кодом (векторные силуэты) в двойном разрешении: 1 пиксель текстуры = ½ пикселя мира.
 * Каждый персонаж — 4 кадра анимации (`<ключ>_0..3`). После отрисовки кадр «пикселизуется»:
 * прозрачность обрезается порогом, каждый цвет притягивается к палитре из 8 цветов, а по верхнему и
 * боковым краям силуэта добавляется тонкий контур-блик. Так палитра моделек не растёт.
 */
export const CHAR_SCALE = 0.5; // масштаб спрайта персонажа в мире
export const CHAR_FRAMES = 4;

const K = 2; // пикселей текстуры на пиксель мира
const SIL = PALETTE[0], RIM = PALETTE[1], BONE = PALETTE[2], RED = PALETTE[3], GOLD = PALETTE[4], ICE = PALETTE[5], GREEN = PALETTE[6], VIOLET = PALETTE[7];

type Ctx = CanvasRenderingContext2D;
interface Def { w: number; h: number; draw: (d: Draw, p: number, i: number) => void }

/** Мини-набор кистей в мировых координатах. */
class Draw {
  constructor(public c: Ctx) {}
  col(v: number) { const s = '#' + v.toString(16).padStart(6, '0'); this.c.fillStyle = s; this.c.strokeStyle = s; return this; }
  ell(x: number, y: number, rx: number, ry: number, rot = 0) { const c = this.c; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); c.fill(); return this; }
  poly(...pts: number[]) { const c = this.c; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); return this; }
  limb(x1: number, y1: number, x2: number, y2: number, w: number) { const c = this.c; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); return this; }
  path(w: number, ...pts: number[]) { const c = this.c; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); return this; }
  /** Точка ровно в один пиксель текстуры (½ пикселя мира) — для глаз и бликов. */
  px(x: number, y: number, n = 1) { this.c.fillRect(x, y, n / K, n / K); return this; }
  rect(x: number, y: number, w: number, h: number) { this.c.fillRect(x, y, w, h); return this; }
}

const S = Math.sin, Co = Math.cos;

/** Две ноги-шага: бедро → стопа; фаза противоположная. */
function legs(d: Draw, p: number, hx1: number, hx2: number, hy: number, fy: number, stride: number, w: number, lift = 1) {
  const a = S(p), b = Co(p);
  d.limb(hx1, hy, hx1 + a * stride, fy - Math.max(0, b) * lift, w);
  d.limb(hx2, hy, hx2 - a * stride, fy - Math.max(0, -b) * lift, w);
}

const DEFS: Record<string, Def> = {
  mage: { w: 24, h: 28, draw(d, p) {
    const bob = -Math.abs(S(p)) * 0.5, sw = S(p) * 0.8;
    d.col(SIL);
    d.ell(10 + S(p) * 1.6, 26.8, 2, 1).ell(14 - S(p) * 1.6, 26.8, 2, 1); // ступни
    d.poly(8, 13 + bob, 15, 13 + bob, 18.2 + sw, 26.6, 15, 27, 11.5, 26.4, 8, 27, 4.8 + sw, 26.6); // мантия с подолом
    d.ell(11.5, 14.2 + bob, 4.6, 2.6);
    d.ell(11.5, 11 + bob, 3, 3);
    d.ell(11.5, 9.2 + bob, 6.8, 1.4);
    d.poly(7.4, 9.2 + bob, 15.6, 9.2 + bob, 13.2, 4 + bob, 10.5, 1.2 + bob + S(p) * 0.3, 8.6, 0.6 + bob, 10.6, 3.5 + bob); // загнутый колпак
    d.limb(14.2, 14 + bob, 18.6, 17.2 + bob, 2.2); // рука к посоху
    d.limb(19.6, 4.6 + bob, 19.6, 27.6, 1.3); // посох
    d.path(0.9, 18.4, 3.6 + bob, 19.6, 5 + bob, 20.8, 3.6 + bob); // оправа навершия
    d.col(ICE).ell(19.6, 3.4 + bob, 1.1, 1.2); // кристалл
    d.px(12.5, 10.5 + bob).px(14, 10.5 + bob); // глаза
    d.col(VIOLET).rect(11.25, 15.5 + bob, 0.5, 10.5); // пояс-лента
  } },
  zombie: { w: 16, h: 18, draw(d, p) {
    d.col(SIL);
    legs(d, p, 7, 9, 12, 17.4, 1.8, 2, 0.8);
    d.ell(8, 9.5, 3.6, 4, 0.3);
    d.ell(10.4, 4.8, 3, 2.7, 0.15);
    d.limb(10, 8, 15.4, 8.2 + S(p) * 0.6, 1.6).limb(8.6, 8.6, 14.6, 10 - S(p) * 0.6, 1.5);
    d.col(GREEN).px(11.5, 4).px(13, 4).px(12, 6, 1);
  } },
  bat: { w: 16, h: 10, draw(d, p) {
    const ty = 5 - 4 * Co(p), my = 5 - 2 * Co(p);
    d.col(SIL);
    d.poly(7, 4.4, 4, my - 0.5, 0.4, ty, 1.6, ty + 1.6, 3, my + 2.2, 4.6, my + 1.4, 5.6, 6.4, 7, 6.2);
    d.poly(9, 4.4, 12, my - 0.5, 15.6, ty, 14.4, ty + 1.6, 13, my + 2.2, 11.4, my + 1.4, 10.4, 6.4, 9, 6.2);
    d.ell(8, 5.2, 2, 2.6);
    d.poly(6.6, 3.4, 7, 1.6, 7.6, 3).poly(9.4, 3.4, 9, 1.6, 8.4, 3); // уши
    d.col(RED).px(7, 4.5).px(8.5, 4.5);
  } },
  tank: { w: 20, h: 22, draw(d, p) {
    const bob = -Math.abs(S(p)) * 0.6;
    d.col(SIL);
    legs(d, p, 7.5, 12.5, 15, 21.4, 1.3, 3.2, 0.9);
    d.ell(10, 11 + bob, 7, 5.6);
    d.ell(10, 5 + bob, 2.9, 2.8);
    d.limb(4, 9 + bob, 2.6, 15.6 + Co(p) * 0.5, 3).limb(16, 9 + bob, 17.4, 15.6 - Co(p) * 0.5, 3);
    d.ell(2.6, 16.4 + Co(p) * 0.5, 1.9, 1.7).ell(17.4, 16.4 - Co(p) * 0.5, 1.9, 1.7);
    d.col(RED).px(9, 4.5 + bob, 2).px(11, 4.5 + bob, 2);
  } },
  shooter: { w: 16, h: 20, draw(d, p) {
    const sw = S(p) * 0.7;
    d.col(SIL);
    d.ell(6.5 + S(p) * 1.4, 19.4, 1.6, 0.8).ell(9.5 - S(p) * 1.4, 19.4, 1.6, 0.8);
    d.poly(5, 8, 11, 8, 12.6 + sw, 19.3, 8, 18.8, 3.4 + sw, 19.3);
    d.ell(8, 6.4, 3.6, 3.4);
    d.poly(4.6, 6.4, 7.4, 0.4, 11.4, 6.4);
    d.limb(9, 10.5, 13.6, 10.6, 1.6);
    d.path(0.8, 13.8, 7.2, 15, 10.6, 13.8, 14); // самострел
    d.col(BONE).limb(12.4, 10.6, 15.6, 10.6, 0.5);
    d.col(SIL).ell(9, 6.6, 2.2, 1.8);
    d.col(RED).px(8.5, 6).px(10, 6);
  } },
  charger: { w: 18, h: 14, draw(d, p) {
    const g = (o: number) => S(p * 1 + o) * 1.6;
    d.col(SIL);
    d.limb(4, 9.5, 4 + g(0), 13.5, 1.6).limb(6.5, 9.5, 6.5 - g(0), 13.5, 1.6);
    d.limb(10.5, 9.5, 10.5 + g(1.5), 13.5, 1.6).limb(13, 9.5, 13 - g(1.5), 13.5, 1.6);
    d.ell(8.5, 7.6, 7, 4);
    d.poly(4, 4, 6, 2.4, 8, 3.6, 10, 2.2, 12, 3.8); // щетина
    d.poly(12.6, 4.4, 17.6, 7.6, 17.2, 9.8, 13, 10.4);
    d.poly(13, 4.8, 14, 2.2, 15.2, 5);
    d.limb(1.8, 6, 0.6, 4.6 + S(p) * 0.6, 0.8); // хвост
    d.col(BONE).poly(16, 9.2, 17.8, 6.8, 17.2, 9.6);
    d.col(RED).px(15, 6.5, 2);
  } },
  slime: { w: 20, h: 14, draw(d, p) {
    const s = S(p) * 0.08;
    d.col(SIL);
    d.ell(10, 9.4, 9 * (1 + s), 4.6 * (1 - s));
    d.ell(10, 6.2 + s * 6, 5.6 * (1 + s), 4.2 * (1 - s));
    d.c.clearRect(0, 13.6, 20, 2);
    d.col(GREEN).px(6.5, 7 + s * 8, 2).px(12, 7 + s * 8, 2);
  } },
  slime_small: { w: 10, h: 8, draw(d, p) {
    const s = S(p) * 0.1;
    d.col(SIL);
    d.ell(5, 5.2, 4.6 * (1 + s), 2.6 * (1 - s));
    d.ell(5, 3.6 + s * 3, 2.8 * (1 + s), 2.2 * (1 - s));
    d.c.clearRect(0, 7.8, 10, 2);
    d.col(GREEN).px(3.5, 4).px(6, 4);
  } },
  summoner: { w: 18, h: 20, draw(d, p) {
    const sw = S(p) * 0.6, raise = S(p) * 0.7;
    d.col(SIL);
    d.ell(6 + S(p) * 1.2, 19.4, 1.6, 0.8).ell(9 - S(p) * 1.2, 19.4, 1.6, 0.8);
    d.poly(4, 8, 11, 8, 12.6 + sw, 19.3, 7.5, 18.6, 2 + sw, 19.3);
    d.ell(7.5, 6.6, 3.8, 3.6);
    d.poly(3.8, 6.6, 7, 0.4, 11.2, 6.6);
    d.limb(9.5, 10.5, 14.4, 11 - raise, 1.6);
    d.limb(14.6, 4 - raise, 14.6, 19.6, 1);
    d.col(BONE).ell(14.6, 2.6 - raise, 1.7, 1.6);
    d.col(SIL).px(13.8, 2.4 - raise).px(15, 2.4 - raise);
    d.col(VIOLET).px(7.5, 6.2).px(9, 6.2);
  } },
  bomber: { w: 12, h: 15, draw(d, p, i) {
    d.col(SIL);
    d.limb(4.6, 12.5, 4.6 + S(p) * 1.2, 14.8, 1.2).limb(7.4, 12.5, 7.4 - S(p) * 1.2, 14.8, 1.2);
    d.ell(6, 9.8 - Math.abs(S(p)) * 0.4, 4.4, 4.2);
    d.path(0.7, 6, 5.6, 7.4, 3.4, 8.6, 2.6);
    d.col(i % 2 ? RED : GOLD).ell(9, 1.8, 0.9 + (i % 2) * 0.3, 0.9 + (i % 2) * 0.3);
    d.col(RED).px(4.5, 9, 2).px(7, 9, 2).rect(4.5, 11.5, 3, 0.5);
  } },
  shield: { w: 20, h: 19, draw(d, p) {
    const sb = S(p) * 0.4;
    d.col(SIL);
    legs(d, p, 6.5, 9, 12.6, 18.6, 1.3, 2.4, 0.8);
    d.ell(8, 10, 4.6, 4.2);
    d.ell(8, 4.8, 2.9, 3);
    d.poly(6, 2.4, 8, -0.2, 10, 2.4); // гребень шлема
    d.limb(10.5, 9.5, 13.5, 10.5, 1.8);
    d.col(BONE).ell(15.8, 10.6 + sb, 3.4, 6);
    d.col(SIL).ell(15.8, 10.6 + sb, 2.8, 5.4);
    d.col(BONE).rect(15.5, 6.5 + sb, 0.5, 8);
    d.col(GOLD).px(8.5, 4.5).px(10, 4.5);
  } },
  skeleton: { w: 9, h: 14, draw(d, p) {
    d.col(BONE);
    d.limb(4, 9.6, 3 + S(p) * 1.4, 13.6, 0.8).limb(5, 9.6, 6 - S(p) * 1.4, 13.6, 0.8);
    d.limb(4.5, 5, 4.5, 9.4, 0.8).limb(3.4, 9.6, 5.6, 9.6, 0.9);
    d.limb(3, 6.2, 6, 6.2, 0.6).limb(3.2, 7.6, 5.8, 7.6, 0.6);
    d.limb(4.5, 5.6, 1.6 + S(p) * 0.8, 9, 0.6).limb(4.5, 5.6, 7.4 - S(p) * 0.8, 9, 0.6);
    d.ell(4.5, 2.8, 2.2, 2.2);
    d.col(SIL).px(3.5, 2.5, 2).px(5, 2.5, 2);
  } },
  golem: { w: 18, h: 16, draw(d, p) {
    const bob = -Math.abs(S(p)) * 0.5;
    d.col(BONE);
    legs(d, p, 6.5, 11.5, 11, 15.6, 1.2, 2.8, 0.8);
    d.ell(9, 8 + bob, 6.4, 4.6);
    d.ell(9, 3.2 + bob, 2.6, 2.4);
    d.limb(3.6, 6.6 + bob, 2.2, 11.6 + Co(p) * 0.4, 2.6).limb(14.4, 6.6 + bob, 15.8, 11.6 - Co(p) * 0.4, 2.6);
    d.col(GREEN).px(8, 3 + bob, 2).px(9.5, 3 + bob, 2);
  } },
  boss_colossus: { w: 35, h: 30, draw(d, p) {
    const bob = -Math.abs(S(p)) * 1;
    d.col(SIL);
    legs(d, p, 13, 22, 20, 29.4, 2, 5.4, 1.4);
    d.ell(17.5, 15 + bob, 12, 8);
    d.ell(17.5, 7 + bob, 5, 4.6);
    d.poly(8, 10 + bob, 13, 5 + bob, 22, 5 + bob, 27, 10 + bob);
    d.limb(6.5, 12 + bob, 3.4, 22.4 + Co(p) * 0.8, 5).limb(28.5, 12 + bob, 31.6, 22.4 - Co(p) * 0.8, 5);
    d.ell(3.4, 23.6 + Co(p) * 0.8, 3.2, 2.8).ell(31.6, 23.6 - Co(p) * 0.8, 3.2, 2.8);
    d.col(RIM).path(0.5, 14, 13 + bob, 16, 16 + bob, 15, 19 + bob).path(0.5, 22, 12 + bob, 20.5, 15 + bob); // трещины
    d.col(RED).rect(14.5, 6.5 + bob, 1.5, 1).rect(19, 6.5 + bob, 1.5, 1);
  } },
  boss_queen: { w: 36, h: 21, draw(d, p) {
    const ty = 9 - 8 * Co(p), my = 9 - 4 * Co(p);
    d.col(SIL);
    d.poly(16, 6, 9, my - 1, 0.5, ty, 2.5, ty + 3, 5.5, my + 4, 8.5, my + 2.5, 11.5, my + 5.5, 14.5, 11, 16.5, 10);
    d.poly(20, 6, 27, my - 1, 35.5, ty, 33.5, ty + 3, 30.5, my + 4, 27.5, my + 2.5, 24.5, my + 5.5, 21.5, 11, 19.5, 10);
    d.ell(18, 8.6, 3.4, 4.6);
    d.ell(18, 15.2 + S(p) * 0.3, 2.6, 5);
    d.ell(18, 4, 2.6, 2.4);
    d.col(GOLD).poly(16, 2.4, 16.4, 0.4, 17, 2).poly(17.6, 2, 18, 0, 18.4, 2).poly(19, 2, 19.6, 0.4, 20, 2.4);
    d.col(GOLD).rect(16.5, 13, 3, 0.5).rect(16.75, 15, 2.5, 0.5).rect(17, 17, 2, 0.5);
    d.col(RED).px(17, 3.5, 2).px(18.5, 3.5, 2);
  } },
  boss_lich: { w: 35, h: 28, draw(d, p, i) {
    const h = S(p) * 1, sw = S(p * 2) * 0.6;
    d.col(SIL);
    const hem: number[] = [];
    for (let k = 0; k <= 8; k++) hem.push(27 - k * 2.6 + (k % 2 ? sw : -sw), 27.6 - (k % 2) * 2.4 + (i % 2 && k % 2 ? 0.6 : 0));
    d.poly(9 + h * 0.2, 11 + h, 20 + h * 0.2, 11 + h, 27.5, 27, ...hem.slice(2), 4, 27);
    d.ell(14.5, 12.5 + h, 6.4, 3.2);
    d.limb(19.5, 13 + h, 29.4, 15.4 + h, 2.2).limb(10, 13 + h, 6, 19 + h, 2);
    d.limb(29.8, 7 + h, 29.8, 28, 1.2);
    d.col(ICE).ell(29.8, 6 + h, 1.4, 1.8);
    d.col(BONE).ell(14.5, 7 + h, 4, 3.8).ell(14.5, 10 + h, 2.6, 1.6);
    d.col(SIL).ell(13, 7 + h, 1.1, 1.2).ell(16, 7 + h, 1.1, 1.2).rect(13.5, 10 + h, 2, 0.5);
    d.col(ICE).px(13, 7 + h).px(16, 7 + h);
    d.col(GOLD).poly(11, 4 + h, 11.4, 0.6 + h, 12.6, 3.2 + h, 14.5, 0 + h, 16.4, 3.2 + h, 17.6, 0.6 + h, 18, 4 + h);
  } },
};

/** Притянуть цвет к палитре, обрезать полупрозрачность и добавить контур-блик. */
function pixelize(c: Ctx, w: number, h: number) {
  const img = c.getImageData(0, 0, w, h), a = img.data;
  const pal = PALETTE.map((v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255]);
  const idx = new Int8Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    if (a[i * 4 + 3] < 110) { a[i * 4 + 3] = 0; continue; }
    // цвет без премультипликации уже в r,g,b; ближайший цвет палитры
    let best = 0, bd = 1e9;
    for (let k = 0; k < pal.length; k++) {
      const dr = a[i * 4] - pal[k][0], dg = a[i * 4 + 1] - pal[k][1], db = a[i * 4 + 2] - pal[k][2];
      const dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (dd < bd) { bd = dd; best = k; }
    }
    idx[i] = best;
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : idx[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let k = idx[i];
    if (k < 0) continue;
    if (k === 0 && (at(x, y - 1) < 0 || at(x - 1, y) < 0 || at(x + 1, y) < 0)) k = 1;
    const [r, g, b] = pal[k];
    a[i * 4] = r; a[i * 4 + 1] = g; a[i * 4 + 2] = b; a[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}

/** Собирает текстуру 'chars' со всеми кадрами всех персонажей. */
export function buildCharacters(scene: Phaser.Scene) {
  const cells: { key: string; w: number; h: number; i: number; def: Def }[] = [];
  for (const [key, def] of Object.entries(DEFS)) {
    for (let i = 0; i < CHAR_FRAMES; i++) cells.push({ key: `${key}_${i}`, w: def.w * K, h: def.h * K, i, def });
  }
  const AW = 1024, pad = 2;
  let x = 0, y = 0, rowH = 0;
  const pos = cells.map((c) => {
    if (x + c.w + pad > AW) { x = 0; y += rowH + pad; rowH = 0; }
    const r = { x, y };
    x += c.w + pad; rowH = Math.max(rowH, c.h);
    return r;
  });
  const tex = scene.textures.createCanvas('chars', AW, Phaser.Math.Pow2.GetNext(y + rowH + pad))!;
  const ctx = tex.getContext();
  const tmp = document.createElement('canvas');
  const tc = tmp.getContext('2d', { willReadFrequently: true })!;
  cells.forEach((c, n) => {
    tmp.width = c.w; tmp.height = c.h;
    tc.setTransform(K, 0, 0, K, 0, 0);
    tc.clearRect(0, 0, c.def.w, c.def.h);
    c.def.draw(new Draw(tc), (c.i / CHAR_FRAMES) * Math.PI * 2, c.i);
    tc.setTransform(1, 0, 0, 1, 0, 0);
    pixelize(tc, c.w, c.h);
    ctx.drawImage(tmp, pos[n].x, pos[n].y);
    tex.add(c.key, 0, pos[n].x, pos[n].y, c.w, c.h);
  });
  tex.refresh();
}
