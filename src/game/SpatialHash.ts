import type { Enemy } from './types';

/**
 * Пространственная сетка для врагов. Перестраивается раз в кадр.
 * Ключ ячейки упаковывается в число, ячейки-массивы переиспользуются.
 */
export class SpatialHash {
  private cells = new Map<number, Enemy[]>();
  private used: Enemy[][] = [];
  constructor(public size = 32) {}

  private key(cx: number, cy: number) { return ((cx + 32768) << 16) | ((cy + 32768) & 0xffff); }

  clear() {
    for (const a of this.used) a.length = 0;
    this.used.length = 0;
    // мир бесконечный: периодически выбрасываем старые пустые ячейки
    if (this.cells.size > 4000) this.cells.clear();
  }

  insert(e: Enemy) {
    const k = this.key(Math.floor(e.x / this.size), Math.floor(e.y / this.size));
    let arr = this.cells.get(k);
    if (!arr) { arr = []; this.cells.set(k, arr); }
    if (arr.length === 0) this.used.push(arr);
    arr.push(e);
  }

  /** Все враги, чей круг пересекается с кругом (x,y,r). */
  query(x: number, y: number, r: number, out: Enemy[]): Enemy[] {
    out.length = 0;
    const s = this.size;
    const pad = 16; // максимальный радиус обычного врага (боссы проверяются отдельно)
    const x0 = Math.floor((x - r - pad) / s), x1 = Math.floor((x + r + pad) / s);
    const y0 = Math.floor((y - r - pad) / s), y1 = Math.floor((y + r + pad) / s);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const arr = this.cells.get(this.key(cx, cy));
        if (!arr || arr.length === 0) continue;
        for (let i = 0; i < arr.length; i++) {
          const e = arr[i];
          if (!e.active) continue;
          const dx = e.x - x, dy = e.y - y, rr = r + e.r;
          if (dx * dx + dy * dy <= rr * rr) out.push(e);
        }
      }
    }
    return out;
  }

  /** Ближайший враг в радиусе maxR (поиск расширяющимися кольцами ячеек). */
  nearest(x: number, y: number, maxR: number, skip?: (e: Enemy) => boolean): Enemy | null {
    const s = this.size;
    const cx0 = Math.floor(x / s), cy0 = Math.floor(y / s);
    const maxRing = Math.ceil(maxR / s);
    const maxD = maxR * maxR;
    let best: Enemy | null = null;
    let bestD = maxD; // взвешенное расстояние: элиты и боссы «ближе» (см. TARGET_PRIORITY)
    for (let ring = 0; ring <= maxRing; ring++) {
      for (let cx = cx0 - ring; cx <= cx0 + ring; cx++) {
        for (let cy = cy0 - ring; cy <= cy0 + ring; cy++) {
          if (ring > 0 && cx !== cx0 - ring && cx !== cx0 + ring && cy !== cy0 - ring && cy !== cy0 + ring) continue;
          const arr = this.cells.get(this.key(cx, cy));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const e = arr[i];
            if (!e.active || (skip && skip(e))) continue;
            const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
            if (d >= maxD) continue;
            const wd = targetWeight(e) * d;
            if (wd < bestD) { bestD = wd; best = e; }
          }
        }
      }
      // всё, что в следующих кольцах, гарантированно дальше даже с учётом приоритета элит
      if (best && ring * s * TARGET_PRIORITY_R >= Math.sqrt(bestD)) break;
    }
    return best;
  }

  /** Соседи в 3×3 ячейках (для расталкивания). */
  neighbors(e: Enemy, out: Enemy[]): Enemy[] {
    out.length = 0;
    const s = this.size;
    const cx0 = Math.floor(e.x / s), cy0 = Math.floor(e.y / s);
    for (let cx = cx0 - 1; cx <= cx0 + 1; cx++) {
      for (let cy = cy0 - 1; cy <= cy0 + 1; cy++) {
        const arr = this.cells.get(this.key(cx, cy));
        if (!arr) continue;
        for (let i = 0; i < arr.length && out.length < 12; i++) if (arr[i] !== e) out.push(arr[i]);
      }
    }
    return out;
  }
}

/**
 * Автоприцел предпочитает опасных врагов: элита и босс считаются «ближе» обычных
 * (квадрат расстояния умножается на этот коэффициент). Иначе толпа мелочи
 * закрывает элиту от заклинаний, и волна элиты тянется минутами.
 */
export const TARGET_PRIORITY = 0.3;
const TARGET_PRIORITY_R = Math.sqrt(TARGET_PRIORITY);
export function targetWeight(e: Enemy): number { return e.elite || e.boss ? TARGET_PRIORITY : 1; }
