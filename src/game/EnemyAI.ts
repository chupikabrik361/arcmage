import { C } from '../gfx/palette';
import type { GameScene } from '../scenes/GameScene';
import type { Enemy } from './types';

/**
 * Поведение врагов: выставляет желаемую скорость (vx, vy) и запускает атаки.
 * Вызывается каждый кадр для незамороженных врагов. dt уже учитывает замедление времени.
 */
export function think(w: GameScene, e: Enemy, dt: number) {
  const p = w.player;
  let tx = p.x, ty = p.y;
  if (e.pullT > 0) { tx = e.pullX; ty = e.pullY; }
  else if (!e.boss) {
    const g = w.tauntingGolem(e);
    if (g) { tx = g.x; ty = g.y; }
  }
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const pdx = p.x - e.x, pdy = p.y - e.y;
  const pd = Math.hypot(pdx, pdy) || 1;
  const sp = e.speed;
  const P = e.def.p || {};
  e.st -= dt;

  const chase = () => { e.vx = ux * sp; e.vy = uy * sp; };

  switch (e.def.behavior) {
    case 'swarm': {
      const wob = Math.sin(w.runTime * 5 + e.id) * 0.7;
      e.vx = (ux - uy * wob) * sp;
      e.vy = (uy + ux * wob) * sp;
      break;
    }
    case 'shooter': {
      const R = P.range;
      if (e.pullT > 0 || pd > R) chase();
      else if (pd < R * 0.65) { e.vx = (-pdx / pd) * sp; e.vy = (-pdy / pd) * sp; }
      else { const s = e.id % 2 ? 0.5 : -0.5; e.vx = (-pdy / pd) * sp * s; e.vy = (pdx / pd) * sp * s; }
      if (e.st <= 0 && pd < R * 1.4) {
        e.st = P.reload * (0.8 + Math.random() * 0.4);
        w.shootHostile(e.x, e.y, Math.atan2(pdy, pdx), P.boltSpeed, e.dmg, C.fire);
      }
      break;
    }
    case 'charger': {
      if (e.phase === 0) {
        chase();
        if (pd < P.range && e.st <= 0 && e.pullT <= 0) {
          e.phase = 1; e.st = P.windup; e.ax = pdx / pd; e.ay = pdy / pd;
          const len = P.dash * P.dashTime;
          const me = e, token = e.atk;
          w.telegraph({ kind: 'line', x: e.x, y: e.y, x2: e.x + e.ax * len, y2: e.y + e.ay * len, w: e.r * 2 + 4, dur: P.windup,
            alive: () => me.active && me.atk === token, onFire: () => {} });
        }
      } else if (e.phase === 1) {
        e.vx = 0; e.vy = 0;
        if (e.st <= 0) { e.phase = 2; e.st = P.dashTime; }
      } else {
        e.vx = e.ax * P.dash; e.vy = e.ay * P.dash;
        if (e.st <= 0) { e.phase = 0; e.st = 1.6; }
      }
      break;
    }
    case 'bomber': {
      if (e.phase === 0) {
        chase();
        if (pd < 20) {
          e.phase = 1; e.st = P.fuse;
          const me = e, token = e.atk;
          w.telegraph({ kind: 'circle', x: e.x, y: e.y, r: P.blast, dur: P.fuse, alive: () => me.active && me.atk === token, onFire: () => {} });
        }
      } else {
        e.vx = 0; e.vy = 0;
        if (e.st <= 0) w.bomberExplode(e, P.blast);
      }
      break;
    }
    case 'summoner': {
      const R = P.range;
      if (e.pullT > 0 || pd > R) chase();
      else if (pd < R * 0.7) { e.vx = (-pdx / pd) * sp; e.vy = (-pdy / pd) * sp; }
      else { e.vx = 0; e.vy = 0; }
      if (e.st <= 0 && pd < 260) {
        e.st = P.every;
        w.fx.ring(e.x, e.y, 2, 20, C.purple, 0.4, 2);
        for (let i = 0; i < P.spawn; i++) {
          const a = (i / P.spawn) * Math.PI * 2;
          w.spawnEnemy('bat', e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12);
        }
      }
      break;
    }
    case 'shield': {
      // разворачивается к магу медленно — его можно обойти сбоку
      const want = Math.atan2(pdy, pdx);
      let diff = want - e.face;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.face += Math.sign(diff) * Math.min(Math.abs(diff), 2.2 * dt);
      chase();
      break;
    }
    case 'boss':
      bossThink(w, e, dt, pd, pdx, pdy);
      break;
    default:
      chase();
  }
}

function bossThink(w: GameScene, e: Enemy, _dt: number, pd: number, pdx: number, pdy: number) {
  const p = w.player;
  const ux = pdx / pd, uy = pdy / pd;
  const sp = e.speed;
  const id = e.def.id;

  if (id === 'colossus') {
    if (e.phase === 0) {
      e.vx = ux * sp; e.vy = uy * sp;
      if (e.st <= 0) {
        e.atk++;
        e.phase = 1;
        if (e.atk % 3 === 0) {
          // круговой удар вокруг себя
          const R = 80;
          e.st = 1.3;
          w.telegraph({ kind: 'circle', x: e.x, y: e.y, r: R, dur: 1.3, alive: () => e.active, onFire: () => {
            w.shake(0.01, 250);
            w.fx.ring(e.x, e.y, 10, R, C.stone, 0.4, 4, 0.3);
            if (Math.hypot(p.x - e.x, p.y - e.y) < R + p.r) w.damagePlayer(e.dmg * 1.2);
          } });
        } else {
          // прыжок-удар в точку, где стоит маг
          const tx = p.x, ty = p.y, R = 44;
          e.st = 1.05;
          w.telegraph({ kind: 'circle', x: tx, y: ty, r: R, dur: 1.0, alive: () => e.active, onFire: () => {
            e.x = tx; e.y = ty;
            w.shake(0.012, 250);
            w.fx.ring(tx, ty, 6, R, C.stone, 0.35, 4, 0.4);
            w.fx.burst(tx, ty, C.gray, 16, 100, 0.5);
            if (Math.hypot(p.x - tx, p.y - ty) < R + p.r) w.damagePlayer(e.dmg);
          } });
        }
      }
    } else {
      e.vx = 0; e.vy = 0;
      if (e.st <= 0) { e.phase = 0; e.st = 2.0; }
    }
    return;
  }

  if (id === 'queen') {
    if (e.phase === 0) {
      e.vx = ux * sp; e.vy = uy * sp;
      if (e.st <= 0) {
        e.atk++;
        if (e.atk % 3 === 0) {
          e.st = 2.5;
          w.fx.ring(e.x, e.y, 4, 40, C.purple, 0.5, 3);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            w.spawnEnemy('bat', e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20);
          }
        } else {
          e.phase = 1; e.st = 0.9; e.ax = ux; e.ay = uy;
          const len = 300;
          w.telegraph({ kind: 'line', x: e.x, y: e.y, x2: e.x + ux * len, y2: e.y + uy * len, w: e.r * 2 + 8, dur: 0.9, alive: () => e.active, onFire: () => {} });
        }
      }
    } else if (e.phase === 1) {
      e.vx = 0; e.vy = 0;
      if (e.st <= 0) { e.phase = 2; e.st = 0.8; }
    } else {
      e.vx = e.ax * 375; e.vy = e.ay * 375;
      if (Math.random() < 0.5) w.fx.trail(e.x, e.y, C.purple, 0, 0, 0.4);
      if (e.st <= 0) { e.phase = 0; e.st = 2.2; }
    }
    return;
  }

  // lich: держит дистанцию, кольца снарядов и «дождь» из красных зон
  if (pd > 170) { e.vx = ux * sp; e.vy = uy * sp; }
  else if (pd < 110) { e.vx = -ux * sp; e.vy = -uy * sp; }
  else { e.vx = -uy * sp * 0.6; e.vy = ux * sp * 0.6; }
  if (e.st <= 0) {
    e.atk++;
    e.st = 2.6;
    if (e.atk % 2 === 1) {
      const n = 14, off = Math.random();
      for (let i = 0; i < n; i++) w.shootHostile(e.x, e.y, ((i + off) / n) * Math.PI * 2, 70, e.dmg * 0.8, C.purple);
      if (e.atk % 4 === 3) for (let i = 0; i < 5; i++) w.spawnEnemy('zombie', e.x + (Math.random() - 0.5) * 50, e.y + (Math.random() - 0.5) * 50);
    } else {
      for (let i = 0; i < 6; i++) {
        const tx = p.x + (i === 0 ? 0 : (Math.random() - 0.5) * 140), ty = p.y + (i === 0 ? 0 : (Math.random() - 0.5) * 140);
        const R = 24;
        w.telegraph({ kind: 'circle', x: tx, y: ty, r: R, dur: 1.2 + i * 0.08, alive: () => e.active, onFire: () => {
          w.fx.ring(tx, ty, 4, R, C.purple, 0.3, 2, 0.4);
          w.fx.burst(tx, ty, C.purple, 6, 60, 0.4, true);
          if (Math.hypot(p.x - tx, p.y - ty) < R + p.r) w.damagePlayer(e.dmg);
        } });
      }
    }
  }
}
