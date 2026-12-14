import { RES } from '../gfx/render';
import { CHAR_SCALE } from '../gfx/characters';
import { BIOMES } from '../gfx/palette';
import Phaser from 'phaser';
import { ACHIEVEMENTS } from '../data/achievements';
import { META_UPGRADES } from '../data/meta';
import { SCHOOLS, SCHOOL_ORDER, isSchoolOpen, type School } from '../data/schools';
import { SPELL_BY_ID } from '../data/spells';
import { platform } from '../platform';
import { audio } from '../audio';
import { profile } from '../save/profile';
import { defaultSave } from '../save/SaveRepository';
import { btn, clearUI, fmtTime, h, hex, uiRoot } from '../ui/dom';

type Screen = 'main' | 'play' | 'shop' | 'schools' | 'ach' | 'records' | 'settings';

export class MenuScene extends Phaser.Scene {
  private floor!: Phaser.GameObjects.TileSprite;
  private vignette!: Phaser.GameObjects.Image;
  private props: { img: Phaser.GameObjects.Image; fx: number; fy: number; ph: number; key: string }[] = [];
  private mage!: Phaser.GameObjects.Image;
  private t = 0;

  constructor() { super('Menu'); }

  create() {
    platform.setClosingConfirmation(false);
    const W = this.scale.width, H = this.scale.height;
    this.floor = this.add.tileSprite(0, 0, W, H, 'floor').setOrigin(0).setTileScale(RES);
    // декор и силуэты врагов, притаившиеся по краям тьмы
    this.props = [
      ['cactus', 0.12, 0.2, 1], ['tree', 0.86, 0.32, 1], ['rock_big', 0.2, 0.9, 1], ['skull_big', 0.75, 0.93, 1],
      ['zombie', 0.1, 0.62, 2], ['shooter', 0.9, 0.6, 2], ['bat', 0.78, 0.14, 2], ['tank', 0.14, 0.42, 2],
    ].map(([f, fx, fy, kind]) => {
      const isChar = kind === 2;
      const img = this.add.image(W * (fx as number), H * (fy as number), isChar ? 'chars' : 'atlas', isChar ? `${f}_0` : (f as string)).setScale(isChar ? 2 * RES * CHAR_SCALE : 2 * RES);
      if (kind === 1) img.setTint(BIOMES.desert.decor).setAlpha(0.7); else img.setFlipX((fx as number) > 0.5);
      return { img, fx: fx as number, fy: fy as number, ph: Math.random() * 6, key: isChar ? (f as string) : '' };
    });
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(W, H);
    this.mage = this.add.image(W / 2, H * 0.8, 'chars', 'mage_0').setScale(3 * RES * CHAR_SCALE);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => { this.scale.off('resize', this.onResize, this); clearUI(); });
    this.show('main');
    this.game.events.emit('debug-menu', this);
  }

  private onResize() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setSize(W, H);
    this.floor.setSize(W, H);
    this.vignette.setDisplaySize(W, H);
    for (const p of this.props) p.img.setPosition(W * p.fx, H * p.fy);
    this.mage.setPosition(W / 2, H * 0.8);
  }

  update(_: number, dt: number) {
    this.t += dt / 1000;
    this.floor.setTilePosition(this.t * 4, this.t * 2);
    this.mage.y = Math.round(this.scale.height * 0.8 + Math.sin(this.t * 1.5) * 2 * RES);
    for (const p of this.props) {
      p.img.y = Math.round(this.scale.height * p.fy + Math.sin(this.t * 1.2 + p.ph) * 1.5 * RES);
      if (p.key === 'bat') p.img.setFrame(`bat_${Math.floor(this.t * 8 + p.ph) % 4}`, false, false);
    }
  }

  show(s: Screen) {
    audio.unlock();
    clearUI();
    const root = uiRoot();
    const back = () => btn('← Назад', () => this.show('main'), 'btn secondary');
    const d = profile.data;
    const ess = h('div', { class: 'essence' }, `✦ ${d.essence} эссенции`);

    switch (s) {
      case 'main': {
        root.append(h('div', { class: 'screen center' },
          h('div', { class: 'title' }, 'АРХИМАГ'),
          h('div', { class: 'subtitle' }, 'Выживи. Собери билд. Стань легендой.'),
          ess,
          btn('Играть', () => this.show('play'), 'btn gold'),
          btn('Магазин', () => this.show('shop'), 'btn'),
          btn('Школы магии', () => this.show('schools'), 'btn'),
          h('div', { class: 'row' },
            btn('Достижения', () => this.show('ach'), 'btn secondary small'),
            btn('Рекорды', () => this.show('records'), 'btn secondary small'),
            btn('Настройки', () => this.show('settings'), 'btn secondary small')),
        ));
        break;
      }
      case 'play': {
        const list = h('div', { class: 'list' }, ...SCHOOL_ORDER.map((id) => {
          const sc = SCHOOLS[id];
          const open = isSchoolOpen(d.unlockedSchools, id);
          return h('div', {
            class: 'item' + (open ? '' : ' locked'), style: { '--c': hex(sc.color), cursor: open ? 'pointer' : 'default' },
            onclick: () => { if (open) this.startRun(id); else this.show('schools'); },
          }, h('div', { class: 'icon' }, sc.icon),
          h('div', { class: 'grow' }, h('div', { class: 'name' }, sc.name), h('div', { class: 'desc' }, open ? `${sc.desc} Старт: ${SPELL_BY_ID[sc.startSpell].name}.` : `🔒 Открыть за ${sc.unlockCost} эссенции`)));
        }));
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, 'Выбери школу'), list, back()));
        break;
      }
      case 'shop': {
        const list = h('div', { class: 'list' }, ...META_UPGRADES.map((u) => {
          const lvl = profile.up(u.id);
          const maxed = lvl >= u.max;
          const cost = u.cost(lvl);
          return h('div', { class: 'item' + (maxed ? ' done' : '') },
            h('div', { class: 'grow' },
              h('div', { class: 'name' }, u.name),
              h('div', { class: 'desc' }, maxed ? u.desc(lvl) : `${lvl ? `Сейчас: ${u.desc(lvl)}. ` : ''}Далее: ${u.desc(lvl + 1)}`),
              h('div', { class: 'pips' }, ...Array.from({ length: u.max }, (_, i) => h('div', { class: 'pip' + (i < lvl ? ' on' : '') })))),
            maxed ? h('div', { class: 'hint' }, 'MAX') : btn(`✦${cost}`, () => {
              if (d.essence < cost) { platform.haptic('error'); return; }
              d.essence -= cost;
              d.upgrades[u.id] = lvl + 1;
              platform.haptic('success');
              profile.commit();
              this.show('shop');
            }, 'btn small' + (d.essence < cost ? ' secondary' : '')));
        }));
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, 'Магазин'), ess, list, back()));
        break;
      }
      case 'schools': {
        const list = h('div', { class: 'list' }, ...SCHOOL_ORDER.map((id) => {
          const sc = SCHOOLS[id];
          const open = isSchoolOpen(d.unlockedSchools, id);
          return h('div', { class: 'item' + (open ? ' done' : ''), style: { '--c': hex(sc.color) } },
            h('div', { class: 'icon' }, sc.icon),
            h('div', { class: 'grow' }, h('div', { class: 'name' }, sc.name), h('div', { class: 'desc' }, sc.desc)),
            open ? h('div', { class: 'hint' }, '✓') : btn(`✦${sc.unlockCost}`, () => this.unlock(id), 'btn small' + (d.essence < sc.unlockCost ? ' secondary' : '')));
        }));
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, 'Школы магии'),
          h('div', { class: 'hint' }, 'Открытые школы дают заклинания в забеге, даже если стартуешь другой школой. Эволюции требуют двух школ, а верность одной школе даёт мастерство.'),
          ess, list, back()));
        break;
      }
      case 'ach': {
        const list = h('div', { class: 'list' }, ...ACHIEVEMENTS.map((a) => {
          const done = d.achievements.includes(a.id);
          return h('div', { class: 'item' + (done ? ' done' : ' locked') },
            h('div', { class: 'icon' }, done ? '★' : '☆'),
            h('div', { class: 'grow' }, h('div', { class: 'name' }, a.name), h('div', { class: 'desc' }, a.desc)),
            h('div', { class: 'hint' }, `✦${a.reward}`));
        }));
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, `Достижения ${d.achievements.length}/${ACHIEVEMENTS.length}`), list, back()));
        break;
      }
      case 'records': {
        const r = d.records;
        const stat = (v: string | number, l: string) => h('div', { class: 'stat' }, h('b', null, String(v)), h('span', null, l));
        const runs = h('div', { class: 'list' });
        profile.repo.topRuns().then((top) => runs.replaceChildren(...top.map((run, i) =>
          h('div', { class: 'item', style: { '--c': hex(SCHOOLS[run.school]?.color ?? 0xffffff) } },
            h('div', { class: 'icon' }, `${i + 1}`),
            h('div', { class: 'grow' }, h('div', { class: 'name' }, `${fmtTime(run.time)} · ${SCHOOLS[run.school]?.name}`),
              h('div', { class: 'desc' }, `☠ ${run.kills} · ур. ${run.level} · боссы ${run.bosses} · ✦${run.essence}`))))));
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, 'Рекорды'),
          h('div', { class: 'stats-grid' },
            stat(fmtTime(r.bestTime), 'лучшее время'), stat(r.bestKills, 'убийств за забег'),
            stat(r.bestLevel, 'лучший уровень'), stat(r.totalRuns, 'забегов'),
            stat(r.totalKills, 'всего убийств'), stat(r.totalBosses, 'боссов повержено')),
          h('div', { class: 'h2' }, 'Лучшие забеги'), runs,
          h('div', { class: 'hint' }, 'Общая таблица лидеров появится с сервером.'),
          back()));
        break;
      }
      case 'settings': {
        const st = d.settings;
        const toggle = (label: string, key: keyof typeof st) => {
          const sw = h('div', { class: 'switch' + (st[key] ? ' on' : '') });
          return h('div', { class: 'toggle', onclick: () => {
            st[key] = !st[key]; sw.classList.toggle('on', st[key]); profile.applySettings(); profile.commit();
          } }, label, sw);
        };
        let confirm = false;
        const reset = btn('Сбросить прогресс', () => {
          if (!confirm) { confirm = true; reset.textContent = 'Точно? Нажми ещё раз'; return; }
          profile.data = defaultSave();
          profile.commit();
          this.show('main');
        }, 'btn secondary small');
        root.append(h('div', { class: 'screen' }, h('div', { class: 'h2' }, 'Настройки'),
          toggle('Тряска камеры', 'screenShake'),
          toggle('Вибрация', 'haptics'), toggle('Звук', 'sound'),
          h('div', { class: 'hint' }, platform.isTelegram ? 'Прогресс сохраняется в облаке Telegram.' : 'Прогресс сохраняется в браузере (localStorage).'),
          reset, back()));
        break;
      }
    }
  }

  private unlock(id: School) {
    const d = profile.data;
    const cost = SCHOOLS[id].unlockCost;
    if (d.essence < cost) { platform.haptic('error'); return; }
    d.essence -= cost;
    d.unlockedSchools.push(id);
    platform.haptic('success');
    profile.commit();
    this.show('schools');
  }

  startRun(school: School) {
    platform.haptic('light');
    clearUI();
    this.scene.start('Game', { school });
  }
}
