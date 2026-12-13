import Phaser from 'phaser';
import { SCHOOLS } from '../data/schools';
import { PASSIVE_BY_ID } from '../data/passives';
import { EVOLUTIONS } from '../data/evolutions';
import { joy } from '../game/controls';
import { describeCard, type Card } from '../game/LevelUp';
import { profile } from '../save/profile';
import { platform } from '../platform';
import { audio } from '../audio';
import { btn, fmtTime, h, hex, uiRoot } from '../ui/dom';
import type { GameScene } from './GameScene';

const JOY_R = 34;

/** Оверлей поверх игры: HUD (DOM), плавающий джойстик (Phaser), карточки уровня, пауза. */
export class UIScene extends Phaser.Scene {
  private game_!: GameScene;
  private g!: Phaser.GameObjects.Graphics;
  private hud!: HTMLElement;
  private modal: HTMLElement | null = null;
  private el: Record<string, HTMLElement> = {};
  private last: Record<string, string> = {};
  private joyId = -1;
  private bx = 0; private by = 0; private kx = 0; private ky = 0;
  private chipsKey = '';

  constructor() { super('UI'); }

  create() {
    this.game_ = this.scene.get('Game') as GameScene;
    this.g = this.add.graphics().setDepth(100);
    this.buildHud();
    this.joyId = -1;
    joy.active = false; joy.x = 0; joy.y = 0;

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      audio.unlock();
      if (this.joyId !== -1 || this.game_.paused) return;
      if (p.y < this.scale.height * 0.5) return; // джойстик — только в нижней половине
      this.joyId = p.id;
      this.bx = this.kx = p.x; this.by = this.ky = p.y;
      joy.active = true; joy.x = 0; joy.y = 0;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyId) return;
      let dx = p.x - this.bx, dy = p.y - this.by;
      const d = Math.hypot(dx, dy);
      if (d > JOY_R) {
        // база «едет» за пальцем, чтобы не нужно было возвращать палец к центру
        this.bx += (dx / d) * (d - JOY_R); this.by += (dy / d) * (d - JOY_R);
        dx = p.x - this.bx; dy = p.y - this.by;
      }
      this.kx = p.x; this.ky = p.y;
      const m = Math.hypot(dx, dy);
      if (m < 4) { joy.x = 0; joy.y = 0; } else { joy.x = dx / JOY_R; joy.y = dy / JOY_R; }
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.joyId) return;
      this.joyId = -1; joy.active = false; joy.x = 0; joy.y = 0;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.events.once('shutdown', () => { this.hud.remove(); this.modal?.remove(); this.modal = null; joy.active = false; });
  }

  private buildHud() {
    const e = this.el;
    e.xpFill = h('div', { class: 'fill' });
    e.lvl = h('div', { class: 'lvl' }, 'УР 1');
    e.timer = h('div', { class: 'timer' }, '0:00');
    e.kills = h('div', null, '☠ 0');
    e.hp = h('div', { class: 'hp-text' }, '');
    e.coins = h('div', null, '◉ 0');
    e.bossName = h('div', { class: 'name' });
    e.bossFill = h('div');
    e.boss = h('div', { class: 'bossbar' }, e.bossName, h('div', { class: 'bar' }, e.bossFill));
    e.chips = h('div', { class: 'chips' });
    const pause = h('button', { class: 'pause-btn click', onclick: () => this.game_.openPause() }, 'II');
    this.hud = h('div', { class: 'hud passthrough' },
      h('div', { class: 'xpbar' }, e.xpFill, e.lvl),
      h('div', { class: 'hud-row' },
        h('div', { class: 'side' }, e.kills, e.hp),
        e.timer,
        h('div', { class: 'side right' }, e.coins, pause)),
      e.boss,
      e.chips,
    );
    uiRoot().append(this.hud);
  }

  private set(key: string, val: string, prop: 'text' | 'width' = 'text') {
    if (this.last[key] === val) return;
    this.last[key] = val;
    if (prop === 'text') this.el[key].textContent = val;
    else this.el[key].style.width = val;
  }

  update() {
    const w = this.game_;
    if (!w.player) return;
    const p = w.player;
    this.set('xpFill', `${Math.min(100, (p.xp / p.xpNext) * 100).toFixed(1)}%`, 'width');
    this.set('lvl', `УР ${p.level}`);
    this.set('timer', fmtTime(w.runTime));
    this.set('kills', `☠ ${w.kills}`);
    this.set('hp', `♥ ${Math.ceil(p.hp)}/${Math.round(p.maxHp)}${p.shield > 0 ? ` +${Math.ceil(p.shield)}` : ''}`);
    this.set('coins', `◉ ${w.coins}`);
    const b = w.boss;
    if (b && b.active) {
      this.el.boss.classList.add('show');
      this.set('bossName', b.def.name);
      this.set('bossFill', `${Math.max(0, (b.hp / b.maxHp) * 100).toFixed(1)}%`, 'width');
    } else this.el.boss.classList.remove('show');

    const key = w.spells.map((s) => s.id + s.level).join() + '|' + [...w.passives].join() + w.evolutions.join();
    if (key !== this.chipsKey) {
      this.chipsKey = key;
      this.el.chips.replaceChildren(
        ...w.spells.map((s) => h('div', { class: 'chip', style: { '--c': hex(SCHOOLS[s.school].color) } }, `${s.cfg.name} ${s.cfg.tags.includes('evolution') ? '✦' : s.level}`)),
        ...[...w.passives].map(([id, l]) => h('div', { class: 'chip', style: { '--c': '#c8c8dc' } }, `${PASSIVE_BY_ID[id].icon}${l}`)),
      );
    }

    // джойстик
    this.g.clear();
    if (this.joyId !== -1) {
      this.g.fillStyle(0xffffff, 0.08); this.g.fillCircle(this.bx, this.by, JOY_R);
      this.g.lineStyle(2, 0xffffff, 0.25); this.g.strokeCircle(this.bx, this.by, JOY_R);
      this.g.fillStyle(0xffffff, 0.35); this.g.fillCircle(this.kx, this.ky, 12);
    }
  }

  banner(text: string, color: number) {
    const el = h('div', { class: 'banner passthrough', style: { color: hex(color) } }, text);
    uiRoot().append(el);
    setTimeout(() => el.remove(), 2300);
  }

  hideOverlays() { this.modal?.remove(); this.modal = null; }

  private openModal(...children: (Node | string)[]) {
    this.hideOverlays();
    // во время модалки джойстик отпускаем
    this.joyId = -1; joy.active = false; joy.x = 0; joy.y = 0;
    this.modal = h('div', { class: 'modal' }, ...children);
    uiRoot().append(this.modal);
  }

  showLevelUp(cards: Card[], rerolls: number, onPick: (c: Card) => void, onReroll: () => Card[] | null) {
    const list = h('div', { class: 'list' });
    let left = rerolls;
    const rerollBtn = btn(`Реролл (${left})`, () => {
      const next = onReroll();
      if (!next) return;
      left--;
      rerollBtn.textContent = `Реролл (${left})`;
      if (left <= 0) rerollBtn.setAttribute('disabled', '');
      render(next);
    }, 'btn secondary small');
    if (left <= 0) rerollBtn.setAttribute('disabled', '');
    let locked = false;
    const render = (cs: Card[]) => {
      list.replaceChildren(...cs.map((c, i) => {
        const v = describeCard(c);
        return h('button', {
          class: 'card' + (c.kind === 'evolution' ? ' evo' : ''),
          style: { '--c': hex(v.color), animationDelay: `${i * 60}ms` },
          onclick: () => {
            if (locked) return;
            locked = true;
            this.hideOverlays();
            onPick(c);
          },
        }, h('div', { class: 'icon' }, v.icon),
        h('div', { class: 'grow' }, h('div', { class: 's' }, v.sub || v.badge), h('div', { class: 't' }, v.title), h('div', { class: 'd' }, v.desc), v.sub ? h('div', { class: 'b' }, v.badge) : null));
      }));
    };
    render(cards);
    // небольшая задержка, чтобы случайный тап джойстика не выбрал карточку
    list.style.pointerEvents = 'none';
    setTimeout(() => (list.style.pointerEvents = ''), 350);
    this.openModal(h('div', { class: 'head' }, `Уровень ${this.game_.player.level}!`), list, rerollBtn);
  }

  showPause(onResume: () => void, onQuit: () => void) {
    const w = this.game_;
    const s = profile.data.settings;
    const toggle = (label: string, key: 'damageNumbers' | 'screenShake' | 'haptics') => {
      const sw = h('div', { class: 'switch' + (s[key] ? ' on' : '') });
      return h('div', { class: 'toggle', onclick: () => {
        s[key] = !s[key];
        sw.classList.toggle('on', s[key]);
        if (key === 'damageNumbers') w.fx.numbersEnabled = s.damageNumbers;
        profile.applySettings();
        profile.commit();
      } }, label, sw);
    };
    const build = h('div', { class: 'list' },
      ...w.spells.map((sp) => h('div', { class: 'item', style: { '--c': hex(SCHOOLS[sp.school].color) } },
        h('div', { class: 'icon' }, SCHOOLS[sp.school].icon),
        h('div', { class: 'grow' }, h('div', { class: 'name' }, `${sp.cfg.name} — ур. ${sp.level}`), h('div', { class: 'desc' }, sp.cfg.desc)))),
      ...w.evolutions.map((id) => h('div', { class: 'item done' }, h('div', { class: 'icon' }, '✦'), h('div', { class: 'grow' }, h('div', { class: 'name' }, EVOLUTIONS.find((e) => e.id === id)!.name)))),
    );
    let confirmQuit = false;
    const quit = btn('Сдаться', () => {
      if (!confirmQuit) { confirmQuit = true; quit.textContent = 'Точно сдаться?'; return; }
      this.hideOverlays();
      onQuit();
    }, 'btn secondary');
    this.openModal(
      h('div', { class: 'head' }, 'Пауза'),
      btn('Продолжить', () => { this.hideOverlays(); platform.haptic('light'); onResume(); }),
      toggle('Цифры урона', 'damageNumbers'),
      toggle('Тряска камеры', 'screenShake'),
      toggle('Вибрация', 'haptics'),
      h('div', { class: 'h2' }, 'Билд'),
      build,
      quit,
    );
  }
}
