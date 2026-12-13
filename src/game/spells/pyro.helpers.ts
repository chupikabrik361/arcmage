import type { GameScene } from '../../scenes/GameScene';
import type { Enemy } from '../types';

/** Самая плотная точка толпы среди случайной выборки врагов около (x,y). */
export function densestEnemy(w: GameScene, x: number, y: number, range: number, r: number, exclude: Enemy[] = []): Enemy | null {
  const cand = w.query(x, y, range);
  if (!cand.length) return null;
  let best: Enemy | null = null, bestN = -1;
  for (let i = 0; i < 14; i++) {
    const e = cand[(Math.random() * cand.length) | 0];
    if (exclude.includes(e)) continue;
    const n = w.countIn(e.x, e.y, r);
    if (n > bestN) { bestN = n; best = e; }
  }
  return best;
}
