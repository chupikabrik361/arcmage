import { RES } from '../gfx/render';
import { CHAR_FRAMES, CHAR_SCALE } from '../gfx/characters';
import Phaser from 'phaser';
import { DIFFICULTY, DROPS, PLAYER_BASE } from '../data/difficulty';
import { BOSS_ORDER, ELITE, ELITE_MODS, ENEMIES, type EliteMod } from '../data/enemies';
import { EVOLUTIONS, masteryDmg } from '../data/evolutions';
import { PASSIVE_BY_ID, type StatKey } from '../data/passives';
import { SCHOOLS, openSchools, type School } from '../data/schools';
import { SPELL_BY_ID } from '../data/spells';
import { C, BIOMES, pickBiome, type Biome } from '../gfx/palette';
import { mulberry } from '../gfx/sprites';
import { joy } from '../game/controls';
import { think } from '../game/EnemyAI';
import { Fx } from '../game/Fx';
import { rollCards, type Card } from '../game/LevelUp';
import { SpatialHash, TARGET_PRIORITY, targetWeight } from '../game/SpatialHash';
import { SPELL_CLASSES } from '../game/spells/registry';
import type { Spell } from '../game/spells/Spell';
import type { Ally, Corpse, Enemy, Gem, PlayerState, Projectile, Rune, RunStats, Telegraph } from '../game/types';
import { audio } from '../audio';
import { platform } from '../platform';
import { profile } from '../save/profile';
import type { UIScene } from './UIScene';

const MAX_ENEMIES = 450;
const MAX_PROJECTILES = 360;
const MAX_GEMS = 320;
const MAX_ALLIES = 26;
const HIST_STEP = 0.05;
const HIST_LEN = 64; // ~3.2 c

export interface ShootOpts {
  x: number; y: number; angle: number; speed: number;
  frame: string; tint: number; r: number; dmg: number; life: number; pierce: number;
  school: School | null;
  rotate?: boolean; trail?: number; hold?: number; launchSpeed?: number; hostile?: boolean; blockable?: boolean;
  onHit?: Projectile['onHit']; onEnd?: Projectile['onEnd']; onStep?: Projectile['onStep'];
}

interface HitOpts { dot?: boolean; lsMul?: number; }
interface HistEntry { x: number; y: number; hp: number; flip: boolean; }

/** Летающие и парящие анимируются и на месте. */
const ALWAYS_ANIM = new Set(['bat', 'boss_queen', 'boss_lich', 'bomber', 'slime', 'slime_small']);

export class GameScene extends Phaser.Scene {
  player!: PlayerState;
  playerSprite!: Phaser.GameObjects.Image;
  stats!: RunStats;
  school: School = 'pyro';

  spells: Spell[] = [];
  spellMap = new Map<string, Spell>();
  passives = new Map<StatKey, number>();
  evolutions: string[] = [];
  /** Ступень мастерства по школам (награда за билд из одной школы, см. MASTERY). */
  mastery = new Map<School, number>();

  enemies: Enemy[] = [];
  allies: Ally[] = [];
  projectiles: Projectile[] = [];
  gems: Gem[] = [];
  telegraphs: Telegraph[] = [];
  private vignetteGround!: Phaser.GameObjects.Image;
  private vignetteTop!: Phaser.GameObjects.Image;
  runes: Rune[] = [];
  corpses: Corpse[] = [];
  hash = new SpatialHash(32);

  fx!: Fx;
  gUnder!: Phaser.GameObjects.Graphics;
  gOver!: Phaser.GameObjects.Graphics;
  floor!: Phaser.GameObjects.TileSprite;
  biome: Biome = 'swamp';
  decor: Phaser.GameObjects.Image[] = [];

  runTime = 0;
  kills = 0;
  coins = 0;
  bossesKilled = 0;
  threat = 0;
  aliveCount = 0;
  bossIndex = 0;
  boss: Enemy | null = null;
  pendingPicks = 0;
  /** Сколько из pendingPicks пришло из сундуков (для заголовка карточек). */
  pendingChests = 0;
  rerolls = 0;
  revives = 0;
  choices = 3;
  ended = false;
  god = false;
  /** В забеге использовалась отладочная панель: рекорды и достижения не засчитываются. */
  cheated = false;
  /** Статистика для отладки и балансных тестов: полезный урон по врагам и урон, полученный магом. */
  dmgDealt = 0;
  dmgTaken = 0;

  pauses = new Set<string>();
  private spawnAcc = 0;
  private swarmT = 0;
  private nextElite = DIFFICULTY.eliteEvery;
  private nextBoss = DIFFICULTY.bossEvery;
  private echoQueue: { spell: Spell; t: number }[] = [];
  private history: HistEntry[] = [];
  private histHead = 0;
  private histT = 0;
  private laters: { t: number; fn: () => void }[] = [];
  private lsBudget = 0;
  private lsTimer = 0;
  private dmgHapticT = 0;
  private mergeT = 0;
  private nextId = 1;
  private gemCount = 0;
  private golems: Ally[] = [];
  private tmp: Enemy[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private ui!: UIScene;

  constructor() { super('Game'); }

  // ───────────────────────── жизненный цикл ─────────────────────────

  create(data: { school?: School }) {
    this.resetState(data.school || 'pyro');
    const W = this.scale.width, H = this.scale.height;

    this.biome = pickBiome();
    this.floor = this.add.tileSprite(0, 0, W, H, `floor_${this.biome}`).setOrigin(0).setScrollFactor(0).setDepth(-10);
    // Темнота: сильная виньетка только по земле (персонажи и телеграфы над ней остаются читаемыми)
    // и лёгкая — поверх всего мира.
    this.vignetteGround = this.add.image(0, 0, 'vignette').setScrollFactor(0).setDepth(-4);
    this.vignetteTop = this.add.image(0, 0, 'vignette').setScrollFactor(0).setDepth(50).setAlpha(0.15);
    this.cameras.main.setZoom(RES);
    this.fitOverlays();
    for (let i = 0; i < 70; i++) this.decor.push(this.add.image(0, 0, 'atlas', 'rock').setDepth(-5).setVisible(false));
    this.gUnder = this.add.graphics().setDepth(2);
    this.gOver = this.add.graphics().setDepth(30);
    this.fx = new Fx(this);
    this.fx.numbersEnabled = false; // цифры урона убраны по просьбе игрока

    for (let i = 0; i < MAX_ENEMIES; i++) this.enemies.push(this.makeEnemy());
    for (let i = 0; i < MAX_PROJECTILES; i++) this.projectiles.push(this.makeProjectile());
    for (let i = 0; i < MAX_GEMS; i++) this.gems.push({ active: false, sprite: this.add.image(0, 0, 'atlas', 'gem').setDepth(5).setVisible(false), x: 0, y: 0, value: 0, kind: 'xp', magnet: false, v: 0 });
    for (let i = 0; i < MAX_ALLIES; i++) this.allies.push({ active: false, kind: 'skeleton', sprite: this.add.image(0, 0, 'chars', 'skeleton_0').setScale(CHAR_SCALE).setDepth(11).setVisible(false), x: 0, y: 0, r: 5, hp: 0, maxHp: 0, dmg: 0, life: 0, atkT: 0, hurtT: 0, flaming: false });

    this.playerSprite = this.add.image(0, 0, 'chars', 'mage_0').setScale(CHAR_SCALE).setDepth(12);
    this.cameras.main.centerOn(0, 0);

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ESC,P') as Record<string, Phaser.Input.Keyboard.Key>;
    this.keys.ESC.on('down', () => this.openPause());
    this.keys.P.on('down', () => this.openPause());

    this.recalcStats();
    this.player.hp = this.player.maxHp;
    this.addSpell(SCHOOLS[this.school].startSpell);

    this.scene.launch('UI');
    this.ui = this.scene.get('UI') as UIScene;

    const onHidden = (hidden: boolean) => { if (hidden) this.openPause(); };
    this.game.events.on('app-hidden', onHidden);
    const onResize = () => this.onResize();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.game.events.off('app-hidden', onHidden);
      this.scale.off('resize', onResize);
      for (const s of this.spells) s.dispose();
      this.input.keyboard?.removeAllKeys(true);
    });

    platform.setClosingConfirmation(true);
    this.game.events.emit('debug-game', this);
  }

  private resetState(school: School) {
    this.school = school;
    this.spells = []; this.spellMap = new Map(); this.passives = new Map(); this.evolutions = []; this.mastery = new Map();
    this.enemies = []; this.allies = []; this.projectiles = []; this.gems = [];
    this.telegraphs = []; this.runes = []; this.corpses = []; this.decor = [];
    this.hash = new SpatialHash(32);
    this.runTime = 0; this.kills = 0; this.coins = 0; this.bossesKilled = 0; this.threat = 0;
    this.aliveCount = 0; this.bossIndex = 0; this.boss = null; this.pendingPicks = 0; this.pendingChests = 0;
    this.ended = false; this.god = false; this.cheated = false; this.dmgDealt = 0; this.dmgTaken = 0;
    this.pauses = new Set();
    this.spawnAcc = 0; this.swarmT = 0;
    this.nextElite = DIFFICULTY.eliteEvery; this.nextBoss = DIFFICULTY.bossEvery;
    this.echoQueue = []; this.history = []; this.histHead = 0; this.histT = 0; this.laters = [];
    this.lsBudget = 0; this.lsTimer = 0; this.dmgHapticT = 0; this.mergeT = 0; this.gemCount = 0;
    this.golems = [];
    this.rerolls = PLAYER_BASE.rerolls + profile.up('reroll');
    this.revives = profile.up('revive');
    this.choices = PLAYER_BASE.choices + profile.up('choices');
    this.player = {
      x: 0, y: 0, r: PLAYER_BASE.radius, hp: PLAYER_BASE.hp, maxHp: PLAYER_BASE.hp,
      vx: 0, vy: 0, dirX: 1, dirY: 0, moving: false, moved: 0, hurtT: 0, speed: PLAYER_BASE.speed,
      invuln: 1, shield: 0, shieldMax: 0, shieldBlast: 0,
      level: 1, xp: 0, xpNext: DIFFICULTY.xpToNext(1),
    };
    for (let i = 0; i < HIST_LEN; i++) this.history.push({ x: 0, y: 0, hp: PLAYER_BASE.hp, flip: false });
  }

  private onResize() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setSize(W, H);
    this.floor.setSize(W, H);
    this.fitOverlays();
  }

  /** Экранные слои (scrollFactor 0) под увеличенной камерой: центр экрана, размер экрана в мировых пикселях. */
  private fitOverlays() {
    const W = this.scale.width, H = this.scale.height;
    for (const v of [this.vignetteGround, this.vignetteTop]) v.setPosition(W / 2, H / 2).setDisplaySize(W / RES, H / RES);
  }

  /** Кадр анимации персонажа: меняем только когда он действительно сменился. */
  private animate(s: Phaser.GameObjects.Image, key: string, step: number) {
    const name = `${key}_${((step % CHAR_FRAMES) + CHAR_FRAMES) % CHAR_FRAMES}`;
    if (s.frame.name !== name) s.setFrame(name, false, false);
  }

  get paused() { return this.pauses.size > 0; }

  update(_time: number, deltaMs: number) {
    if (this.paused) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    this.runTime += dt;

    this.updatePlayer(dt);
    this.updateSpawner(dt);

    this.hash.clear();
    for (const e of this.enemies) if (e.active) this.hash.insert(e);
    this.golems = this.allies.filter((a) => a.active && a.kind === 'golem');

    this.updateEnemies(dt);
    this.updateAllies(dt);

    this.lsTimer -= dt;
    if (this.lsTimer <= 0) { this.lsTimer = 1; const v = this.spellMap.get('vampirism'); this.lsBudget = v ? v.s('cap') : 0; }
    for (const s of this.spells) s.onTick(dt);
    this.updateEcho(dt);

    this.updateProjectiles(dt);
    this.updateTelegraphs(dt);
    this.updateGems(dt);
    this.updateLaters(dt);
    for (let i = this.corpses.length - 1; i >= 0; i--) if ((this.corpses[i].t -= dt) <= 0) this.corpses.splice(i, 1);
    for (let i = this.runes.length - 1; i >= 0; i--) if (!this.runes[i].alive) this.runes.splice(i, 1);
    this.fx.update(dt);

    this.render();

    if (this.pendingPicks > 0 && !this.ended && !this.paused) this.openLevelUp();
  }

  // ───────────────────────── игрок ─────────────────────────

  private updatePlayer(dt: number) {
    const p = this.player;
    const k = this.keys;
    let ix = 0, iy = 0;
    if (k.A.isDown || k.LEFT.isDown) ix -= 1;
    if (k.D.isDown || k.RIGHT.isDown) ix += 1;
    if (k.W.isDown || k.UP.isDown) iy -= 1;
    if (k.S.isDown || k.DOWN.isDown) iy += 1;
    if (joy.active) { ix += joy.x; iy += joy.y; }
    let len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; len = 1; }
    p.moving = len > 0.15 && !this.ended;
    p.moved = 0;
    if (p.moving) {
      p.dirX = ix / len; p.dirY = iy / len;
      p.speed = PLAYER_BASE.speed * this.stats.speedMul;
      const sp = p.speed * Math.min(1, len * 1.15);
      p.vx = p.dirX * sp; p.vy = p.dirY * sp;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.moved = sp * dt;
    } else { p.vx = 0; p.vy = 0; }

    if (this.stats.regen > 0) this.heal(this.stats.regen * dt, true);
    p.invuln -= dt;
    p.hurtT -= dt;
    this.dmgHapticT -= dt;

    this.histT += dt;
    if (this.histT >= HIST_STEP) {
      this.histT -= HIST_STEP;
      this.histHead = (this.histHead + 1) % HIST_LEN;
      const h = this.history[this.histHead];
      h.x = p.x; h.y = p.y; h.hp = p.hp; h.flip = p.dirX < 0;
    }
  }

  /** Состояние мага sec секунд назад (для эха и отката). */
  historyAt(sec: number): HistEntry {
    const steps = Math.min(HIST_LEN - 1, Math.round(sec / HIST_STEP));
    return this.history[(this.histHead - steps + HIST_LEN * 2) % HIST_LEN];
  }

  teleportPlayer(x: number, y: number, invuln: number) {
    const p = this.player;
    p.x = x; p.y = y;
    p.invuln = Math.max(p.invuln, invuln);
  }

  heal(n: number, quiet = false) {
    const p = this.player;
    if (p.hp <= 0) return;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + n);
    if (!quiet && p.hp - before >= 1) this.fx.number(p.x, p.y - 10, p.hp - before, C.green);
  }

  spendHp(n: number) {
    const p = this.player;
    p.hp = Math.max(1, p.hp - n);
  }

  /** Удар по магу отбрасывает ближних врагов: стоящего мага не зажимают намертво. */
  repelPulse() {
    const p = this.player, R = PLAYER_BASE.repelR, F = PLAYER_BASE.repelForce;
    for (const e of this.query(p.x, p.y, R)) {
      if (e.boss) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      e.knockX += (dx / d) * F; e.knockY += (dy / d) * F;
    }
    this.fx.ring(p.x, p.y, 4, R, C.white, 0.2, 1, 0.15);
  }

  damagePlayer(amount: number) {
    const p = this.player;
    if (p.invuln > 0 || this.ended || amount <= 0) return;
    if (p.shield > 0) {
      const ab = Math.min(p.shield, amount);
      p.shield -= ab; amount -= ab;
      if (p.shield <= 0) {
        this.explode(p.x, p.y, 60 * this.stats.areaMul, p.shieldMax * p.shieldBlast, 'blood', C.blood);
        this.fx.burst(p.x, p.y, C.blood, 18, 120, 0.5);
      }
      if (amount <= 0) { p.invuln = 0.2; return; }
    }
    this.dmgTaken += amount;
    this.repelPulse();
    if (this.god) { p.invuln = PLAYER_BASE.iframes; return; }
    p.hp -= amount;
    p.invuln = PLAYER_BASE.iframes;
    p.hurtT = 0.12;
    audio.play('hurt');
    if (this.dmgHapticT <= 0) { platform.haptic('medium'); this.dmgHapticT = 0.3; }
    this.shake(0.004, 90);
    this.fx.number(p.x, p.y - 10, amount, C.danger);
    if (p.hp <= 0) this.onDeath();
  }

  private onDeath() {
    const p = this.player;
    if (this.revives > 0) {
      this.revives--;
      p.hp = p.maxHp * 0.5;
      p.invuln = 2.5;
      this.flash(C.gold);
      this.fx.ring(p.x, p.y, 10, 140, C.gold, 0.6, 4, 0.3);
      for (const e of this.query(p.x, p.y, 140)) {
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
        e.knockX = ((e.x - p.x) / d) * 300; e.knockY = ((e.y - p.y) / d) * 300;
        this.hit(e, 60, null);
      }
      this.ui.banner('Второй шанс!', C.gold);
      platform.haptic('heavy');
      return;
    }
    p.hp = 0;
    this.ended = true;
    platform.haptic('heavy');
    audio.play('death');
    this.fx.burst(p.x, p.y, C.purple, 30, 140, 0.9);
    this.playerSprite.setVisible(false);
    this.shake(0.01, 300);
    this.time.delayedCall(1100, () => this.endRun());
  }

  async endRun() {
    if (this.pauses.has('ending')) return;
    this.ended = true;
    this.pauses.add('ending');
    platform.setClosingConfirmation(false);
    const { result, newAch, achReward } = await profile.finishRun({
      school: this.school,
      time: Math.floor(this.runTime),
      kills: this.kills,
      level: this.player.level,
      bosses: this.bossesKilled,
      coins: this.coins,
      build: this.spells.map((s) => ({ id: s.id, level: s.level })),
      evolutions: [...this.evolutions],
    }, this.cheated);
    this.ui.hideOverlays();
    this.scene.stop('UI');
    this.scene.start('GameOver', { result, newAch, achReward, cheated: this.cheated });
  }

  // ───────────────────────── статы, заклинания, пассивки ─────────────────────────

  passiveValue(id: StatKey): number {
    const lvl = this.passives.get(id) || 0;
    return lvl ? PASSIVE_BY_ID[id].values[lvl - 1] : 0;
  }

  recalcStats() {
    const pv = (k: StatKey) => this.passiveValue(k);
    const oldMax = this.player.maxHp;
    this.stats = {
      damageMul: (1 + profile.up('dmg') * 0.05) * (1 + pv('might')) * (1 + PLAYER_BASE.dmgPerLevel * (this.player.level - 1)),
      cdMul: 1 - pv('haste'),
      areaMul: (1 + profile.up('area') * 0.06) * (1 + pv('area')),
      projBonus: pv('multishot'),
      speedMul: 1,
      maxHpBonus: profile.up('hp') * 10 + pv('maxHp'),
      regen: pv('regen'),
      pickupMul: (1 + profile.up('magnet') * 0.15) * (1 + pv('pickup')),
      luck: pv('luck'),
      xpMul: 1 + profile.up('xp') * 0.06,
    };
    const newMax = PLAYER_BASE.hp + this.stats.maxHpBonus;
    this.player.maxHp = newMax;
    if (newMax > oldMax) this.player.hp += newMax - oldMax;
    this.player.hp = Math.min(this.player.hp, newMax);
  }

  spell(id: string): Spell | undefined { return this.spellMap.get(id); }

  addSpell(id: string): Spell | null {
    if (this.spellMap.has(id)) return this.spellMap.get(id)!;
    const Cls = SPELL_CLASSES[id];
    const cfg = SPELL_BY_ID[id];
    if (!Cls || !cfg) return null;
    const s = new Cls(this, cfg);
    this.spells.push(s);
    this.spellMap.set(id, s);
    s.onUpgrade();
    this.recalcStats();
    return s;
  }

  upgradeSpell(id: string) {
    const s = this.spellMap.get(id);
    if (!s) { this.addSpell(id); return; }
    if (s.level >= 5) return;
    s.level++;
    s.onUpgrade();
    this.recalcStats();
  }

  applyEvolution(id: string) {
    const ev = EVOLUTIONS.find((e) => e.id === id);
    if (!ev || this.evolutions.includes(id)) return;
    this.evolutions.push(id);
    for (const [sid, flags] of Object.entries(ev.flags)) {
      const s = this.spellMap.get(sid);
      if (s) { for (const f of flags) s.flags[f] = true; s.onUpgrade(); }
    }
    if (ev.addSpell) this.addSpell(ev.addSpell);
    platform.haptic('success');
    this.flash(C.gold);
    this.ui.banner(`Эволюция: ${ev.name}`, C.gold);
  }

  applyCard(c: Card) {
    switch (c.kind) {
      case 'spell': this.upgradeSpell(c.id); break;
      case 'passive': this.passives.set(c.id, c.next); this.recalcStats(); break;
      case 'evolution': this.applyEvolution(c.id); break;
      case 'mastery': this.mastery.set(c.school, c.tier); this.fx.ring(this.player.x, this.player.y, 6, 70, SCHOOLS[c.school].color, 0.5, 3); break;
      case 'heal': this.heal(this.player.maxHp * 0.3); break;
      case 'gold': this.coins += 15; break;
    }
  }

  openLevelUp() {
    this.pauses.add('levelup');
    platform.haptic('light');
    audio.play('levelup');
    const roll = () => rollCards(this, this.choices, openSchools(profile.data.unlockedSchools));
    const fromChest = this.pendingChests > 0;
    const title = fromChest ? 'Сундук!' : `Уровень ${this.player.level - this.pendingPicks + this.pendingChests + 1}!`;
    this.ui.showLevelUp(title, roll(), this.rerolls, (card) => {
      this.applyCard(card);
      this.pendingPicks = Math.max(0, this.pendingPicks - 1);
      if (fromChest) this.pendingChests = Math.max(0, this.pendingChests - 1);
      this.pauses.delete('levelup');
    }, () => {
      if (this.rerolls <= 0) return null;
      this.rerolls--;
      return roll();
    });
  }

  openPause() {
    if (this.ended || this.pauses.has('pause') || this.pauses.has('levelup')) return;
    this.pauses.add('pause');
    this.ui.showPause(() => this.pauses.delete('pause'), () => { this.pauses.delete('pause'); this.endRun(); });
  }

  // ───────────────────────── эхо и отложенные действия ─────────────────────────

  queueEcho(spell: Spell) {
    const echo = this.spellMap.get('echo');
    if (!echo || spell === echo) return;
    this.echoQueue.push({ spell, t: echo.s('delay') });
  }

  private updateEcho(dt: number) {
    const echo = this.spellMap.get('echo');
    if (!echo) { this.echoQueue.length = 0; return; }
    for (let i = this.echoQueue.length - 1; i >= 0; i--) {
      const q = this.echoQueue[i];
      q.t -= dt;
      if (q.t > 0) continue;
      this.echoQueue.splice(i, 1);
      const pos = this.historyAt(echo.s('delay'));
      q.spell.cast(pos.x, pos.y, echo.s('mult'));
      this.fx.ring(pos.x, pos.y, 2, 12, C.purple, 0.2, 1);
    }
  }

  later(t: number, fn: () => void) { this.laters.push({ t, fn }); }
  private updateLaters(dt: number) {
    for (let i = this.laters.length - 1; i >= 0; i--) {
      const l = this.laters[i];
      if ((l.t -= dt) <= 0) { this.laters.splice(i, 1); l.fn(); }
    }
  }

  // ───────────────────────── поиск целей ─────────────────────────

  nearest(x: number, y: number, maxR: number, skip?: (e: Enemy) => boolean): Enemy | null {
    const e = this.hash.nearest(x, y, maxR, skip);
    // боссы могут не попасть в ячейки из-за большого радиуса — проверяем отдельно (с приоритетом, как у элит)
    const b = this.boss;
    if (b && b.active && b !== e && !(skip && skip(b))) {
      const bd = (b.x - x) ** 2 + (b.y - y) ** 2;
      if (bd < maxR * maxR && (!e || TARGET_PRIORITY * bd < targetWeight(e) * ((e.x - x) ** 2 + (e.y - y) ** 2))) return b;
    }
    return e;
  }

  /** Новый массив врагов, пересекающих круг. */
  query(x: number, y: number, r: number): Enemy[] {
    const out = this.hash.query(x, y, r, this.tmp).slice();
    const b = this.boss;
    if (b && b.active && !out.includes(b) && Math.hypot(b.x - x, b.y - y) < r + b.r) out.push(b);
    return out;
  }

  countIn(x: number, y: number, r: number): number { return this.hash.query(x, y, r, this.tmp).length; }

  nearestN(x: number, y: number, maxR: number, n: number): Enemy[] {
    if (n <= 1) { const e = this.nearest(x, y, maxR); return e ? [e] : []; }
    const all = this.query(x, y, maxR);
    all.sort((a, b) => targetWeight(a) * ((a.x - x) ** 2 + (a.y - y) ** 2) - targetWeight(b) * ((b.x - x) ** 2 + (b.y - y) ** 2));
    return all.slice(0, n);
  }

  tauntingGolem(e: Enemy): Ally | null {
    for (const g of this.golems) if ((g.x - e.x) ** 2 + (g.y - e.y) ** 2 < 90 * 90) return g;
    return null;
  }

  // ───────────────────────── урон ─────────────────────────

  hit(e: Enemy, dmg: number, school: School | null, opts?: HitOpts) {
    if (!e.active || dmg <= 0) return;
    let d = dmg * this.stats.damageMul;
    if (school) d *= 1 + masteryDmg(this.mastery.get(school) || 0);
    if (school === 'electro') {
      const ov = this.spellMap.get('overload');
      // Перегрузка усиливает электричество всегда, а в движении — ещё немного сильнее (штрафа за стояние нет)
      if (ov) d *= 1 + ov.s('k') * (this.player.moving ? 1.3 : 1);
    }
    const bl = this.spellMap.get('bloodlust');
    if (bl) {
      const frac = Math.max(0, Math.min(1, (1 - this.player.hp / this.player.maxHp) / 0.8));
      d *= 1 + bl.s('max') * frac;
    }
    if (e.freezeT > 0) { const sh = this.spellMap.get('shatter'); if (sh) d *= 1 + sh.s('amp'); }
    if (e.witherT > 0) d *= 1 + e.witherAmp;
    let crit = false;
    if (!opts?.dot && Math.random() < 0.05 + this.stats.luck * 0.25) { d *= 2; crit = true; }
    if (school) this.dmgDealt += Math.min(d, Math.max(0, e.hp)); // взрывы огнебесов (school = null) не считаем
    e.hp -= d;
    e.flashT = 0.06;
    if (!opts?.dot) this.fx.number(e.x, e.y - e.r, d, crit ? C.amber : C.white, crit);
    if (this.lsBudget > 0) {
      const v = this.spellMap.get('vampirism');
      if (v) {
        const h = Math.min(this.lsBudget, d * v.s('ls') * (opts?.lsMul || 1));
        this.lsBudget -= h;
        this.heal(h, true);
      }
    }
    if (e.hp <= 0) this.killEnemy(e, school);
  }

  burn(e: Enemy, dps: number, t: number, raw = false) {
    if (!e.active) return;
    const ig = this.spellMap.get('ignite');
    const d = raw ? dps : dps * (ig ? ig.s('burnMul') : 1);
    e.burnDps = e.burnT > 0 ? Math.max(e.burnDps, d) : d;
    e.burnT = Math.max(e.burnT, t);
    if (e.burnTick <= 0) e.burnTick = 0.5;
  }

  slow(e: Enemy, mul: number, t: number) {
    if (e.boss) mul = (1 + mul) / 2;
    e.slowMul = e.slowT > 0 ? Math.min(e.slowMul, mul) : mul;
    e.slowT = Math.max(e.slowT, t);
  }

  freeze(e: Enemy, t: number) {
    if (e.boss) t *= 0.3;
    e.freezeT = Math.max(e.freezeT, t);
  }

  explode(x: number, y: number, r: number, dmg: number, school: School | null, color: number, opts?: { burnDps?: number; burnT?: number; noFx?: boolean }) {
    if (!opts?.noFx) {
      this.fx.ring(x, y, r * 0.3, r, color, 0.3, 2, 0.35);
      this.fx.burst(x, y, color, 8, r * 2.5, 0.35);
    }
    for (const e of this.query(x, y, r)) {
      this.hit(e, dmg, school);
      if (e.active && opts?.burnDps) this.burn(e, opts.burnDps, opts.burnT || 3);
    }
  }

  killEnemy(e: Enemy, school: School | null) {
    if (!e.active) return;
    const info = { frozen: e.freezeT > 0, burning: e.burnT > 0, school };
    e.active = false;
    e.sprite.setVisible(false);
    this.aliveCount--;
    this.kills++;
    audio.play('kill');
    this.fx.burst(e.x, e.y, e.boss ? C.gold : C.gray, e.boss ? 40 : 4, e.boss ? 160 : 50, 0.35, !e.boss);
    if (this.corpses.length > 80) this.corpses.shift();
    this.corpses.push({ x: e.x, y: e.y, t: 6 });

    const luck = 1 + this.stats.luck;
    if (e.boss) {
      this.bossesKilled++;
      this.threat++;
      if (this.boss === e) this.boss = null;
      this.dropGem(e.x, e.y, 'chest', 1);
      for (let i = 0; i < 12; i++) this.dropGem(e.x + (Math.random() - 0.5) * 50, e.y + (Math.random() - 0.5) * 50, 'coin', 1);
      this.heal(this.player.maxHp * 0.3);
      this.ui.banner(`Босс повержен! Угроза ${this.threat}`, C.gold);
      platform.haptic('success');
      this.shake(0.01, 300);
    } else if (e.elite) {
      this.dropGem(e.x, e.y, 'xp', e.xp);
      for (let i = 0; i < 3; i++) this.dropGem(e.x + (Math.random() - 0.5) * 20, e.y + (Math.random() - 0.5) * 20, 'coin', 1);
      if (Math.random() < 0.3 * luck) this.dropGem(e.x + 8, e.y, 'chest', 1);
    } else {
      this.dropGem(e.x, e.y, 'xp', e.xp);
      const r = Math.random();
      if (r < DROPS.coinChance * luck) this.dropGem(e.x + 4, e.y, 'coin', 1);
      else if (r < (DROPS.coinChance + DROPS.heartChance) * luck) this.dropGem(e.x + 4, e.y, 'heart', 1);
      else if (r < (DROPS.coinChance + DROPS.heartChance + DROPS.magnetChance) * luck) this.dropGem(e.x + 4, e.y, 'magnet', 1);
    }
    if (e.def.behavior === 'splitter') {
      const n = e.def.p!.parts;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.spawnEnemy('slime_small', e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 8, e.elite ? { elite: e.elite } : undefined);
      }
    }
    for (const s of this.spells) s.onKill?.(e, info);
  }

  bomberExplode(e: Enemy, blast: number) {
    if (!e.active) return;
    const p = this.player;
    this.fx.ring(e.x, e.y, 4, blast, C.fire, 0.3, 3, 0.4);
    this.fx.burst(e.x, e.y, C.amber, 12, 110, 0.4);
    if (Math.hypot(p.x - e.x, p.y - e.y) < blast + p.r) this.damagePlayer(e.dmg);
    const x = e.x, y = e.y, dmg = e.dmg;
    this.killEnemy(e, null);
    for (const o of this.query(x, y, blast)) this.hit(o, dmg * 1.5, null, { dot: true });
  }

  // ───────────────────────── враги ─────────────────────────

  private makeEnemy(): Enemy {
    return {
      id: 0, active: false, def: ENEMIES.zombie, sprite: this.add.image(0, 0, 'chars', 'zombie_0').setScale(CHAR_SCALE).setDepth(10).setVisible(false),
      x: 0, y: 0, vx: 0, vy: 0, r: 6, hp: 1, maxHp: 1, speed: 0, dmg: 0, xp: 0,
      slowT: 0, slowMul: 1, freezeT: 0, burnT: 0, burnDps: 0, burnTick: 0, witherT: 0, witherAmp: 0,
      timeSlowT: 0, timeSlowMul: 1, pullT: 0, pullX: 0, pullY: 0, pullF: 0, flashT: 0, tintCache: -1,
      elite: null, boss: false, st: 0, phase: 0, ax: 0, ay: 0, atk: 0, face: 0, knockX: 0, knockY: 0,
    };
  }

  spawnEnemy(defId: string, x: number, y: number, opts?: { elite?: EliteMod; boss?: boolean }): Enemy | null {
    const def = ENEMIES[defId];
    if (!def) return null;
    let e: Enemy | undefined;
    if (opts?.boss) e = this.enemies.find((x) => !x.active);
    else if (this.aliveCount < DIFFICULTY.maxEnemies) e = this.enemies.find((x) => !x.active);
    if (!e) return null;
    const t = this.runTime, th = this.threat;
    const hpMul = DIFFICULTY.hpMul(t, th);
    e.id = this.nextId++;
    e.active = true; e.def = def; e.x = x; e.y = y; e.vx = 0; e.vy = 0;
    e.r = def.radius;
    e.maxHp = e.hp = def.hp * hpMul;
    e.speed = def.speed * DIFFICULTY.speedMul(t, th) * (0.9 + Math.random() * 0.2);
    e.dmg = def.damage * DIFFICULTY.dmgMul(t, th);
    e.xp = def.xp;
    e.slowT = 0; e.slowMul = 1; e.freezeT = 0; e.burnT = 0; e.burnDps = 0; e.burnTick = 0;
    e.witherT = 0; e.witherAmp = 0; e.timeSlowT = 0; e.timeSlowMul = 1; e.pullT = 0; e.flashT = 0; e.tintCache = -1;
    e.st = 1 + Math.random(); e.phase = 0; e.atk++; e.knockX = 0; e.knockY = 0; e.face = 0;
    e.elite = opts?.elite || null;
    e.boss = !!opts?.boss;
    let scale = 1;
    if (e.elite) {
      e.maxHp = e.hp = e.hp * ELITE.hpMul;
      e.r *= ELITE.scale; scale = ELITE.scale;
      e.xp *= ELITE.xpMul;
      e.dmg *= 1.3;
      if (e.elite === 'fast') e.speed *= ELITE.speedMulFast;
    }
    if (e.boss) {
      e.maxHp = e.hp = def.hp * hpMul * (1 + 0.5 * Math.floor(this.bossIndex / BOSS_ORDER.length));
      e.speed = def.speed;
      e.st = 2;
    }
    e.sprite.setFrame(def.sprite + '_0').setScale(scale * CHAR_SCALE).setVisible(true).clearTint().setPosition(x, y).setDepth(e.boss ? 13 : 10);
    this.aliveCount++;
    return e;
  }

  private spawnRadius() {
    const W = this.scale.width / RES, H = this.scale.height / RES;
    return Math.hypot(W / 2, H / 2) + 20;
  }

  private ringPoint(angle?: number) {
    const a = angle ?? Math.random() * Math.PI * 2;
    const R = this.spawnRadius();
    return { x: this.player.x + Math.cos(a) * R, y: this.player.y + Math.sin(a) * R };
  }

  private pickEnemyType(): string {
    const t = this.runTime;
    const pool = Object.values(ENEMIES).filter((d) => d.weight > 0 && t >= d.unlockAt && d.behavior !== 'swarm');
    const total = pool.reduce((a, d) => a + d.weight, 0);
    let r = Math.random() * total;
    for (const d of pool) { r -= d.weight; if (r <= 0) return d.id; }
    return 'zombie';
  }

  private updateSpawner(dt: number) {
    const t = this.runTime, th = this.threat;
    const target = DIFFICULTY.targetAlive(t, th);
    this.spawnAcc += dt * DIFFICULTY.spawnPerSec(t, th);
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      if (this.aliveCount >= target) { this.spawnAcc = Math.min(this.spawnAcc, 1); break; }
      const p = this.ringPoint();
      this.spawnEnemy(this.pickEnemyType(), p.x, p.y);
    }
    // стая летучих мышей с одного направления
    if (t >= ENEMIES.bat.unlockAt) {
      this.swarmT -= dt;
      if (this.swarmT <= 0) {
        this.swarmT = DIFFICULTY.swarmEvery;
        const c = this.ringPoint();
        const n = ENEMIES.bat.p!.group + Math.floor(t / 60);
        for (let i = 0; i < n; i++) this.spawnEnemy('bat', c.x + (Math.random() - 0.5) * 40, c.y + (Math.random() - 0.5) * 40);
      }
    }
    // следующий порог считаем от текущего времени, чтобы пропущенные волны не выходили пачкой
    if (t >= this.nextElite) { this.nextElite = (Math.floor(t / DIFFICULTY.eliteEvery) + 1) * DIFFICULTY.eliteEvery; this.spawnEliteWave(); }
    if (t >= this.nextBoss) { this.nextBoss = (Math.floor(t / DIFFICULTY.bossEvery) + 1) * DIFFICULTY.bossEvery; this.spawnBoss(); }
  }

  spawnEliteWave() {
    const n = DIFFICULTY.eliteCount(this.runTime);
    const mods: EliteMod[] = ['fast', 'reflect'];
    for (let i = 0; i < n; i++) {
      const p = this.ringPoint();
      let type = this.pickEnemyType();
      if (type === 'bomber') type = 'zombie';
      this.spawnEnemy(type, p.x, p.y, { elite: mods[(Math.random() * mods.length) | 0] });
    }
    this.ui.banner('Волна элиты!', C.amber);
  }

  spawnBoss() {
    const id = BOSS_ORDER[this.bossIndex % BOSS_ORDER.length];
    const p = this.ringPoint(-Math.PI / 2);
    const e = this.spawnEnemy(id, p.x, p.y, { boss: true });
    this.bossIndex++;
    if (!e) return;
    this.boss = e;
    platform.haptic('heavy');
    audio.play('boss');
    this.shake(0.008, 400);
    this.ui.banner(`БОСС: ${e.def.name}`, C.danger);
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const despawnR = this.spawnRadius() * 1.6;
    const nb = this.tmp2;
    for (const e of this.enemies) {
      if (!e.active) continue;
      const ts = e.timeSlowT > 0 ? e.timeSlowMul : 1;
      e.timeSlowT -= dt;
      const edt = dt * ts;

      if (e.burnT > 0) {
        e.burnT -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.5;
          this.hit(e, e.burnDps * 0.5, 'pyro', { dot: true });
          if (!e.active) continue;
        }
        if (Math.random() < dt * 8) this.fx.trail(e.x + (Math.random() - 0.5) * e.r * 2, e.y - e.r, Math.random() < 0.5 ? C.fire : C.amber, 0, -30, 0.35);
      }
      e.slowT -= dt; e.witherT -= dt; e.pullT -= dt; e.flashT -= dt;

      if (e.freezeT > 0) { e.freezeT -= dt; e.vx = 0; e.vy = 0; }
      else think(this, e, edt);

      // элиты не отстают от мага: издалека догоняют бегом, чтобы бой с волной шёл рядом, а не тянулся минутами
      const far = e.elite && (p.x - e.x) ** 2 + (p.y - e.y) ** 2 > 150 * 150 ? (e.elite === 'fast' ? 1.3 : 2) : 1;
      const mul = (e.slowT > 0 ? e.slowMul : 1) * far;
      let mx = e.vx * mul, my = e.vy * mul;
      if (e.pullT > 0 && e.freezeT <= 0) {
        const dx = e.pullX - e.x, dy = e.pullY - e.y, d = Math.hypot(dx, dy) || 1;
        if (d > 6) { mx += (dx / d) * e.pullF; my += (dy / d) * e.pullF; }
      }
      e.x += (mx + e.knockX) * edt;
      e.y += (my + e.knockY) * edt;
      const kd = Math.max(0, 1 - 8 * dt);
      e.knockX *= kd; e.knockY *= kd;

      // расталкивание
      if (!e.boss) {
        this.hash.neighbors(e, nb);
        for (let i = 0; i < nb.length; i++) {
          const o = nb[i];
          if (!o.active) continue;
          const dx = e.x - o.x, dy = e.y - o.y;
          const rr = (e.r + o.r) * 0.8;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 === 0) continue;
          const d = Math.sqrt(d2), push = ((rr - d) / d) * 0.35;
          e.x += dx * push; e.y += dy * push;
        }
      }

      const pdx = p.x - e.x, pdy = p.y - e.y;
      const pd2 = pdx * pdx + pdy * pdy;
      const rr = e.r + p.r;
      if (pd2 < rr * rr) this.damagePlayer(e.dmg * (e.boss && e.phase === 2 ? 1.5 : 1));

      // далеко отставшие враги переносятся вперёд по ходу движения (мир бесконечный)
      if (!e.boss && pd2 > despawnR * despawnR) {
        const base = p.moving ? Math.atan2(p.dirY, p.dirX) : Math.random() * Math.PI * 2;
        const pt = this.ringPoint(base + (Math.random() - 0.5) * 1.6);
        e.x = pt.x; e.y = pt.y;
      }
    }
  }
  private tmp2: Enemy[] = [];

  // ───────────────────────── союзники ─────────────────────────

  spawnAlly(kind: Ally['kind'], x: number, y: number, hp: number, dmg: number, life: number): Ally | null {
    const a = this.allies.find((a) => !a.active);
    if (!a) return null;
    a.active = true; a.kind = kind; a.x = x; a.y = y;
    a.r = kind === 'golem' ? 9 : 5;
    a.hp = a.maxHp = hp; a.dmg = dmg; a.life = life; a.atkT = 0.3; a.hurtT = 0; a.flaming = false;
    a.sprite.setFrame(kind + '_0').setVisible(true).clearTint().setAlpha(1);
    return a;
  }

  countAllies(kind: Ally['kind']) {
    let n = 0;
    for (const a of this.allies) if (a.active && a.kind === kind) n++;
    return n;
  }

  private updateAllies(dt: number) {
    const p = this.player;
    for (const a of this.allies) {
      if (!a.active) continue;
      a.life -= dt; a.atkT -= dt; a.hurtT -= dt;
      if (a.life <= 0 || a.hp <= 0) {
        a.active = false; a.sprite.setVisible(false);
        this.fx.burst(a.x, a.y, a.flaming ? C.fire : C.light, 8, 60, 0.4, true);
        if (a.flaming) this.explode(a.x, a.y, 30 * this.stats.areaMul, 30, 'pyro', C.fire, { burnDps: 8, burnT: 3 });
        continue;
      }
      const golem = a.kind === 'golem';
      const sp = golem ? 42 : 66;
      const toP = Math.hypot(p.x - a.x, p.y - a.y);
      let tx = p.x, ty = p.y, moveTo = toP > 40;
      const target = toP < 170 ? this.nearest(a.x, a.y, golem ? 130 : 150) : null;
      if (target) {
        tx = target.x; ty = target.y;
        const reach = a.r + target.r + 2;
        const d = Math.hypot(tx - a.x, ty - a.y);
        moveTo = d > reach;
        if (!moveTo && a.atkT <= 0) {
          if (golem) {
            a.atkT = 1.2;
            this.explode(a.x, a.y, 28 * this.stats.areaMul, a.dmg, 'necro', C.light);
            this.shake(0.002, 60);
          } else {
            a.atkT = 0.6;
            this.hit(target, a.dmg, 'necro');
            if (a.flaming && target.active) this.burn(target, 6, 2);
          }
        }
      }
      if (moveTo) {
        const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1;
        a.x += (dx / d) * sp * dt; a.y += (dy / d) * sp * dt;
        a.sprite.setFlipX(dx < 0);
      }
      if (a.hurtT <= 0) {
        const touching = this.hash.query(a.x, a.y, a.r, this.tmp);
        if (touching.length) {
          let dmg = 0;
          for (const e of touching) dmg += e.dmg;
          a.hp -= dmg * (golem ? 0.4 : 1);
          a.hurtT = 0.5;
        }
      }
      if (a.flaming && Math.random() < dt * 10) this.fx.trail(a.x + (Math.random() - 0.5) * 6, a.y - 4, C.fire, 0, -30, 0.3);
      a.sprite.setPosition(Math.round(a.x * RES) / RES, Math.round(a.y * RES) / RES);
      this.animate(a.sprite, a.kind, Math.floor(this.runTime * 7 + a.x * 0.13));
      a.sprite.setTint(a.flaming ? 0xd09070 : 0xffffff);
    }
  }

  // ───────────────────────── снаряды ─────────────────────────

  private makeProjectile(): Projectile {
    return {
      active: false, hostile: false, sprite: this.add.image(0, 0, 'atlas', 'orb').setDepth(20).setVisible(false),
      x: 0, y: 0, vx: 0, vy: 0, r: 3, dmg: 0, life: 0, pierce: 1, school: null, hits: [], hold: 0, launchSpeed: 0,
      rotate: false, blockable: true, timeSlow: 0, trail: 0,
    };
  }

  shoot(o: ShootOpts): Projectile | null {
    const p = this.projectiles.find((x) => !x.active);
    if (!p) return null;
    p.active = true; p.hostile = !!o.hostile;
    p.x = o.x; p.y = o.y;
    p.vx = Math.cos(o.angle) * o.speed; p.vy = Math.sin(o.angle) * o.speed;
    p.r = o.r; p.dmg = o.dmg; p.life = o.life; p.pierce = o.pierce; p.school = o.school;
    p.hits.length = 0; p.hold = o.hold || 0; p.launchSpeed = o.launchSpeed || 0;
    p.rotate = !!o.rotate; p.blockable = o.blockable ?? true; p.timeSlow = 0; p.trail = o.trail || 0;
    p.onHit = o.onHit; p.onEnd = o.onEnd; p.onStep = o.onStep;
    p.sprite.setFrame(o.frame).setTint(o.tint).setVisible(true).setPosition(o.x, o.y).setRotation(p.rotate ? o.angle : 0);
    return p;
  }

  shootHostile(x: number, y: number, angle: number, speed: number, dmg: number, color: number) {
    this.shoot({ x, y, angle, speed, frame: 'orb', tint: color, r: 3, dmg, life: 4, pierce: 1, school: null, hostile: true });
  }

  killProjectile(p: Projectile) {
    if (!p.active) return;
    p.active = false;
    p.sprite.setVisible(false);
    const end = p.onEnd;
    p.onEnd = p.onHit = p.onStep = undefined;
    end?.(p);
  }

  private updateProjectiles(dt: number) {
    const pl = this.player;
    for (const p of this.projectiles) {
      if (!p.active) continue;
      const pdt = p.timeSlow > 0 ? dt * 0.08 : dt;
      p.timeSlow -= dt;
      p.life -= pdt;
      if (p.life <= 0) { this.killProjectile(p); continue; }
      if (p.hold > 0) {
        p.hold -= dt;
        if (p.hold <= 0) {
          const t = this.nearest(p.x, p.y, 300);
          const a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.random() * Math.PI * 2;
          p.vx = Math.cos(a) * p.launchSpeed; p.vy = Math.sin(a) * p.launchSpeed;
        } else {
          p.sprite.setPosition(Math.round(p.x), Math.round(p.y + Math.sin(p.hold * 20) * 1));
          continue;
        }
      }
      p.x += p.vx * pdt; p.y += p.vy * pdt;
      p.onStep?.(p, pdt);
      if (p.trail && Math.random() < 0.5) this.fx.trail(p.x, p.y, p.trail, 0, 0, 0.25);

      if (p.hostile) {
        const dx = p.x - pl.x, dy = p.y - pl.y, rr = p.r + pl.r;
        if (dx * dx + dy * dy < rr * rr) { this.damagePlayer(p.dmg); this.killProjectile(p); continue; }
      } else {
        const hits = this.query(p.x, p.y, p.r);
        for (const e of hits) {
          if (p.hits.includes(e.id)) continue;
          // щитоносец блокирует снаряды спереди
          if (p.blockable && e.def.behavior === 'shield' && e.freezeT <= 0) {
            const a = Math.atan2(p.y - e.y, p.x - e.x);
            let diff = a - e.face;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < (e.def.p?.arc ?? 1)) {
              this.fx.burst(p.x, p.y, C.light, 4, 50, 0.2, true);
              p.onEnd = undefined;
              this.killProjectile(p);
              break;
            }
          }
          // отражающая элитка возвращает снаряд
          if (e.elite === 'reflect' && Math.random() < ELITE.reflectChance) {
            const a = Math.atan2(pl.y - p.y, pl.x - p.x);
            this.fx.ring(p.x, p.y, 2, 8, C.ice, 0.15, 1);
            p.onEnd = undefined;
            this.killProjectile(p);
            this.shootHostile(e.x, e.y, a, 110, e.dmg * 0.5, C.ice);
            break;
          }
          p.hits.push(e.id);
          if (p.dmg > 0) this.hit(e, p.dmg, p.school);
          p.onHit?.(p, e);
          if (--p.pierce <= 0) { this.killProjectile(p); break; }
        }
        if (!p.active) continue;
      }
      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));
    }
  }

  // ───────────────────────── телеграфы ─────────────────────────

  telegraph(o: Partial<Telegraph> & { kind: Telegraph['kind']; dur: number; onFire: () => void }) {
    this.telegraphs.push({
      x: 0, y: 0, r: 0, x2: 0, y2: 0, w: 0, friendly: false, ...o, t: 0,
    } as Telegraph);
  }

  private updateTelegraphs(dt: number) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      if (t.alive && !t.alive()) { this.telegraphs.splice(i, 1); continue; }
      t.t += dt;
      if (t.t >= t.dur) { this.telegraphs.splice(i, 1); t.onFire(); }
    }
  }

  // ───────────────────────── руны ─────────────────────────

  addRune(x: number, y: number, kind: Rune['kind']): Rune {
    const r = { alive: true, x, y, kind };
    this.runes.push(r);
    return r;
  }

  // ───────────────────────── дроп ─────────────────────────

  dropGem(x: number, y: number, kind: Gem['kind'], value: number) {
    const g = this.gems.find((g) => !g.active);
    if (!g) {
      // пул переполнен — добавляем опыт к любому кристаллу
      if (kind === 'xp') { const any = this.gems.find((g) => g.kind === 'xp'); if (any) any.value += value; }
      return;
    }
    g.active = true; g.x = x; g.y = y; g.kind = kind; g.value = value; g.magnet = false; g.v = 0;
    this.gemCount++;
    this.styleGem(g);
    g.sprite.setVisible(true).setPosition(x, y);
  }

  private styleGem(g: Gem) {
    const s = g.sprite;
    if (g.kind === 'xp') {
      if (g.value >= 20) s.setFrame('gem_big').setTint(C.fire);
      else if (g.value >= 5) s.setFrame('gem').setTint(C.green);
      else s.setFrame('gem').setTint(C.ice);
    } else {
      s.setFrame(g.kind).clearTint();
    }
  }

  private updateGems(dt: number) {
    const p = this.player;
    const pr = PLAYER_BASE.pickup * this.stats.pickupMul;
    const pr2 = pr * pr;
    for (const g of this.gems) {
      if (!g.active) continue;
      const dx = p.x - g.x, dy = p.y - g.y;
      const d2 = dx * dx + dy * dy;
      if (!g.magnet && d2 < pr2) { g.magnet = true; g.v = -50; }
      // кристаллы на экране сами медленно ползут к магу: можно стоять на месте и не голодать по опыту
      if (!g.magnet && d2 < DROPS.driftR * DROPS.driftR) {
        const d = Math.sqrt(d2) || 1;
        g.x += (dx / d) * DROPS.driftSpeed * dt; g.y += (dy / d) * DROPS.driftSpeed * dt;
      }
      if (g.magnet) {
        g.v += 600 * dt;
        const d = Math.sqrt(d2) || 1;
        const step = Math.min(d, g.v * dt);
        g.x += (dx / d) * step; g.y += (dy / d) * step;
        if (d < 8) { this.collect(g); continue; }
      }
      g.sprite.setPosition(Math.round(g.x), Math.round(g.y + (g.kind === 'chest' ? Math.sin(this.runTime * 4) * 2 : 0)));
    }
    // слишком много кристаллов — дальние сливаются в один крупный
    this.mergeT -= dt;
    if (this.mergeT <= 0 && this.gemCount > DROPS.maxGems) {
      this.mergeT = 1;
      let target: Gem | null = null;
      for (const g of this.gems) {
        if (!g.active || g.kind !== 'xp' || g.magnet) continue;
        if ((g.x - p.x) ** 2 + (g.y - p.y) ** 2 < 160 * 160) continue;
        if (!target) { target = g; continue; }
        target.value += g.value;
        g.active = false; g.sprite.setVisible(false); this.gemCount--;
      }
      if (target) this.styleGem(target);
    }
  }

  private collect(g: Gem) {
    g.active = false;
    g.sprite.setVisible(false);
    this.gemCount--;
    audio.play('pickup');
    switch (g.kind) {
      case 'xp': this.addXp(g.value * this.stats.xpMul); break;
      case 'coin': this.coins += g.value; break;
      case 'heart': this.heal(DROPS.heal); break;
      case 'magnet': for (const o of this.gems) if (o.active && o.kind === 'xp') o.magnet = true; break;
      case 'chest': this.pendingPicks++; this.pendingChests++; this.heal(this.player.maxHp * 0.1); break;
    }
  }

  addXp(v: number) {
    const p = this.player;
    p.xp += v;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      this.recalcStats();
      p.xpNext = DIFFICULTY.xpToNext(p.level);
      this.pendingPicks++;
      this.fx.ring(p.x, p.y, 4, 40, C.gold, 0.4, 2);
    }
  }

  // ───────────────────────── эффекты ─────────────────────────

  shake(intensity: number, ms: number) {
    if (!profile.data.settings.screenShake) return;
    this.cameras.main.shake(ms, intensity);
  }

  /** Приглушённая вспышка: полупрозрачный слой цвета, а не полноэкранный засвет камеры. */
  flash(color: number) {
    const cam = this.cameras.main;
    const r = this.add.rectangle(cam.width / 2, cam.height / 2, cam.width / RES, cam.height / RES, color, 0.18).setScrollFactor(0).setDepth(55);
    this.tweens.add({ targets: r, alpha: 0, duration: 220, onComplete: () => r.destroy() });
  }

  // ───────────────────────── отрисовка ─────────────────────────

  private render() {
    const p = this.player;
    const cam = this.cameras.main;
    cam.centerOn(Math.round(p.x), Math.round(p.y));
    this.floor.setTilePosition(cam.scrollX, cam.scrollY);
    this.updateDecor();

    // игрок
    const ps = this.playerSprite;
    // шаг: маг слегка подпрыгивает при ходьбе
    ps.setPosition(Math.round(p.x * RES) / RES, Math.round(p.y * RES) / RES);
    this.animate(ps, 'mage', p.moving ? Math.floor(this.runTime * 8) : 0);
    if (p.moving) ps.setFlipX(p.dirX < 0);
    if (p.hurtT > 0) ps.setTintFill(C.danger);
    else ps.clearTint();
    ps.setAlpha(p.invuln > 0 && !this.ended ? (Math.floor(this.runTime * 20) % 2 ? 0.5 : 1) : 1);

    // враги
    for (const e of this.enemies) {
      if (!e.active) continue;
      const s = e.sprite;
      // шаг: враги покачиваются при движении (боссы — тяжелее и медленнее)
      const sp = Math.abs(e.vx) + Math.abs(e.vy);
      const always = ALWAYS_ANIM.has(e.def.sprite);
      const rate = e.boss ? 5 : e.def.sprite === 'bat' ? 12 : 7;
      this.animate(s, e.def.sprite, e.freezeT > 0 || (!always && sp <= 4) ? 0 : Math.floor(this.runTime * rate + e.id * 0.37));
      s.setPosition(Math.round(e.x * RES) / RES, Math.round(e.y * RES) / RES);
      if (e.vx < -1) s.setFlipX(true); else if (e.vx > 1) s.setFlipX(false);
      const want = e.flashT > 0 ? 1 : e.freezeT > 0 ? 2 : e.burnT > 0 ? 3 : e.slowT > 0 ? 4 : 0;
      if (want !== e.tintCache) {
        e.tintCache = want;
        if (want === 1) s.setTintFill(0x9a958c);
        else if (want === 2) s.setTintFill(0x2c4756);
        else if (want === 3) s.setTintFill(0x4a2216);
        else if (want === 4) s.setTintFill(0x262c36);
        else s.clearTint();
      }
    }

    const g = this.gUnder;
    g.clear();
    // тени под всеми персонажами: силуэты «стоят» на земле
    g.fillStyle(0x000000, 0.28);
    for (const e of this.enemies) if (e.active && !e.boss) g.fillEllipse(e.x, e.y + e.r * 0.9, e.r * 2.2, e.r * 0.8);
    for (const a of this.allies) if (a.active) g.fillEllipse(a.x, a.y + 5, 10, 4);
    g.fillEllipse(p.x, p.y + 12, 16, 5);
    // телеграфы
    for (const t of this.telegraphs) {
      const k = Math.min(1, t.t / t.dur);
      const col = t.friendly ? C.amber : C.danger;
      if (t.kind === 'circle') {
        g.fillStyle(col, 0.12); g.fillCircle(t.x, t.y, t.r);
        g.fillStyle(col, 0.22); g.fillCircle(t.x, t.y, t.r * k);
        g.lineStyle(2, col, 0.55 + 0.4 * k); g.strokeCircle(t.x, t.y, t.r);
      } else {
        const dx = t.x2 - t.x, dy = t.y2 - t.y, len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * t.w / 2, ny = (dx / len) * t.w / 2;
        g.fillStyle(col, 0.12);
        g.fillPoints([{ x: t.x + nx, y: t.y + ny }, { x: t.x2 + nx, y: t.y2 + ny }, { x: t.x2 - nx, y: t.y2 - ny }, { x: t.x - nx, y: t.y - ny }], true);
        const mx = t.x + dx * k, my = t.y + dy * k;
        g.fillStyle(col, 0.25);
        g.fillPoints([{ x: t.x + nx, y: t.y + ny }, { x: mx + nx, y: my + ny }, { x: mx - nx, y: my - ny }, { x: t.x - nx, y: t.y - ny }], true);
        g.lineStyle(1, col, 0.5 + 0.4 * k);
        g.strokePoints([{ x: t.x + nx, y: t.y + ny }, { x: t.x2 + nx, y: t.y2 + ny }, { x: t.x2 - nx, y: t.y2 - ny }, { x: t.x - nx, y: t.y - ny }], true);
      }
    }
    // ауры элиток и тени боссов
    for (const e of this.enemies) {
      if (!e.active) continue;
      if (e.elite) {
        g.lineStyle(1, ELITE_MODS[e.elite].color, 0.35 + 0.15 * Math.sin(this.runTime * 4 + e.id));
        g.strokeCircle(e.x, e.y, e.r + 3);
      }
      if (e.boss) {
        g.fillStyle(0x000000, 0.35);
        g.fillEllipse(e.x, e.y + e.r, e.r * 2.2, e.r * 0.8);
      }
      if (e.def.behavior === 'shield' && e.freezeT <= 0) {
        g.lineStyle(2, C.light, 0.5);
        g.beginPath();
        g.arc(e.x, e.y, e.r + 4, e.face - 1, e.face + 1);
        g.strokePath();
      }
    }
    for (const s of this.spells) s.draw(g);
    // полоска HP под магом
    const bw = 20;
    g.fillStyle(0x000000, 0.6); g.fillRect(p.x - bw / 2 - 1, p.y + 15, bw + 2, 4);
    g.fillStyle(C.blood, 1); g.fillRect(p.x - bw / 2, p.y + 16, bw * Math.max(0, p.hp / p.maxHp), 2);

    this.gOver.clear();
    this.fx.draw(this.gOver);
  }

  private updateDecor() {
    const cam = this.cameras.main;
    const CELL = 72;
    const v = cam.worldView;
    const x0 = Math.floor(v.x / CELL) - 1, x1 = Math.floor((v.x + v.width) / CELL) + 1;
    const y0 = Math.floor(v.y / CELL) - 1, y1 = Math.floor((v.y + v.height) / CELL) + 1;
    let i = 0;
    const frames = ['rock', 'rock2', 'tuft', 'tuft', 'grass', 'bones', 'crack', 'crack', 'tuft', 'rock2'];
    const big = ['tree', 'cactus', 'skull_big', 'rock_big', 'rock_big', 'cactus'];
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const r = mulberry((cx * 73856093) ^ (cy * 19349663));
        if (r() > 0.45 || i >= this.decor.length) continue;
        const d = this.decor[i++];
        const roll = r();
        d.setFrame(roll < 0.12 ? big[(r() * big.length) | 0] : frames[(r() * frames.length) | 0]).setPosition(cx * CELL + r() * CELL, cy * CELL + r() * CELL).setVisible(true).setAlpha(roll < 0.12 ? 0.6 : 0.8).setTint(BIOMES[this.biome].decor);
      }
    }
    for (; i < this.decor.length; i++) this.decor[i].setVisible(false);
  }
}
