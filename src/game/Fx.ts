import Phaser from 'phaser';
import { FONT_KEY } from '../gfx/sprites';

interface Particle { active: boolean; s: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; life: number; max: number; drag: number; }
interface DmgNum { active: boolean; t: Phaser.GameObjects.BitmapText; x: number; y: number; life: number; }
export interface Ring { x: number; y: number; r0: number; r1: number; t: number; dur: number; color: number; width: number; fill: number; }
export interface Bolt { pts: number[]; t: number; dur: number; color: number; width: number; }

const MAX_PARTICLES = 260;
const MAX_NUMBERS = 36;
/** Доля частиц от запрошенной: тёмный минималистичный стиль, меньше визуального шума. */
const PARTICLE_SCALE = 0.45;

/** Пулы визуальных эффектов: частицы, цифры урона, кольца, молнии. */
export class Fx {
  particles: Particle[] = [];
  numbers: DmgNum[] = [];
  rings: Ring[] = [];
  bolts: Bolt[] = [];
  private pi = 0;
  private ni = 0;
  numbersEnabled = true;

  constructor(private scene: Phaser.Scene) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = scene.add.image(0, 0, 'atlas', 'dot').setVisible(false).setDepth(40);
      this.particles.push({ active: false, s, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, drag: 3 });
    }
    for (let i = 0; i < MAX_NUMBERS; i++) {
      const t = scene.add.bitmapText(0, 0, FONT_KEY, '').setOrigin(0.5).setVisible(false).setDepth(60);
      this.numbers.push({ active: false, t, x: 0, y: 0, life: 0 });
    }
  }

  burst(x: number, y: number, color: number, n: number, speed = 60, life = 0.4, small = false) {
    // Сдержанный стиль: вдвое меньше частиц, мельче и короче живут.
    n = Math.ceil(n * PARTICLE_SCALE);
    speed *= 0.8; life *= 0.8;
    small = small || n < 6;
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.pi];
      this.pi = (this.pi + 1) % MAX_PARTICLES; // кольцевой пул: при переполнении переиспользуем самые старые
      const a = Math.random() * Math.PI * 2, sp = speed * (0.3 + Math.random() * 0.7);
      p.active = true; p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
      p.life = p.max = life * (0.6 + Math.random() * 0.6); p.drag = 4;
      p.s.setFrame(small ? 'px' : 'dot').setTint(color).setVisible(true).setAlpha(1).setPosition(x, y);
    }
  }

  trail(x: number, y: number, color: number, vx = 0, vy = -20, life = 0.5) {
    if (Math.random() > PARTICLE_SCALE) return;
    const p = this.particles[this.pi];
    this.pi = (this.pi + 1) % MAX_PARTICLES;
    p.active = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.drag = 1;
    p.s.setFrame('px').setTint(color).setVisible(true).setAlpha(1).setPosition(x, y);
  }

  number(x: number, y: number, value: number, color: number, big = false) {
    if (!this.numbersEnabled) return;
    const n = this.numbers[this.ni];
    this.ni = (this.ni + 1) % MAX_NUMBERS;
    n.active = true; n.x = x + (Math.random() - 0.5) * 8; n.y = y - 6; n.life = 0.6;
    n.t.setText(String(Math.round(value))).setTint(color).setScale(big ? 1.25 : 1).setVisible(true).setAlpha(0.85).setPosition(n.x, n.y);
  }

  ring(x: number, y: number, r0: number, r1: number, color: number, dur = 0.3, width = 2, fill = 0) {
    if (this.rings.length > 60) this.rings.shift();
    this.rings.push({ x, y, r0, r1, t: 0, dur, color, width, fill });
  }

  /** Ломаная молния между точками. */
  lightning(x1: number, y1: number, x2: number, y2: number, color: number, dur = 0.14, width = 2) {
    const pts = [x1, y1];
    const segs = 6;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs, j = (Math.random() - 0.5) * Math.min(14, len * 0.25);
      pts.push(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
    }
    pts.push(x2, y2);
    if (this.bolts.length > 50) this.bolts.shift();
    this.bolts.push({ pts, t: 0, dur, color, width });
  }

  update(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; p.s.setVisible(false); continue; }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.s.setPosition(p.x, p.y).setAlpha(Math.min(0.85, (p.life / p.max) * 1.2));
    }
    for (const n of this.numbers) {
      if (!n.active) continue;
      n.life -= dt;
      if (n.life <= 0) { n.active = false; n.t.setVisible(false); continue; }
      n.y -= 26 * dt;
      n.t.setPosition(n.x, n.y).setAlpha(Math.min(0.85, n.life * 3));
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      if (r.t >= r.dur) this.rings.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.t += dt;
      if (b.t >= b.dur) this.bolts.splice(i, 1);
    }
  }

  draw(g: Phaser.GameObjects.Graphics) {
    for (const r of this.rings) {
      const k = r.t / r.dur;
      const rad = r.r0 + (r.r1 - r.r0) * Phaser.Math.Easing.Cubic.Out(k);
      if (r.fill > 0) { g.fillStyle(r.color, r.fill * 0.5 * (1 - k)); g.fillCircle(r.x, r.y, rad); }
      g.lineStyle(Math.max(1, r.width - 1), r.color, 0.75 * (1 - k));
      g.strokeCircle(r.x, r.y, rad);
    }
    for (const b of this.bolts) {
      const a = 1 - b.t / b.dur;
      // без ореола: линия цвета заклинания и тонкая светлая жила внутри
      g.lineStyle(Math.max(2, b.width), b.color, a * 0.9);
      g.beginPath(); g.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i], b.pts[i + 1]);
      g.strokePath();
      g.lineStyle(1, 0xd8d2c6, a * 0.8);
      g.beginPath(); g.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i], b.pts[i + 1]);
      g.strokePath();
    }
  }

  counts() {
    let p = 0;
    for (const x of this.particles) if (x.active) p++;
    return p;
  }
}
