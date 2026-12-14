import { C } from '../gfx/palette';

export type School = 'pyro' | 'cryo' | 'electro' | 'necro' | 'blood' | 'chrono' | 'runes';

export interface SchoolDef {
  id: School;
  name: string;
  color: number;
  desc: string;
  /** Стоимость открытия в эссенции. 0 — открыта сразу. */
  unlockCost: number;
  startSpell: string;
  icon: string;
}

export const SCHOOLS: Record<School, SchoolDef> = {
  pyro: { id: 'pyro', name: 'Пиромантия', color: C.fire, icon: '🔥', unlockCost: 0, startSpell: 'fireball',
    desc: 'Площадь и горение. Держи толпу плотной и выжигай её.' },
  cryo: { id: 'cryo', name: 'Криомантия', color: C.ice, icon: '❄', unlockCost: 0, startSpell: 'ice_shard',
    desc: 'Контроль. Замедляй, замораживай, раскалывай.' },
  electro: { id: 'electro', name: 'Электромантия', color: C.zap, icon: '⚡', unlockCost: 0, startSpell: 'chain_lightning',
    desc: 'Цепи и разряды. Молнии сами находят цели, а в движении бьют ещё больнее.' },
  necro: { id: 'necro', name: 'Некромантия', color: C.green, icon: '☠', unlockCost: 250, startSpell: 'raise_dead',
    desc: 'Армия. Ты слаб, но мёртвые сражаются за тебя.' },
  blood: { id: 'blood', name: 'Магия крови', color: C.blood, icon: '🩸', unlockCost: 400, startSpell: 'blood_lance',
    desc: 'Риск и награда. Платишь здоровьем, сильнее на грани смерти.' },
  chrono: { id: 'chrono', name: 'Хрономантия', color: C.purple, icon: '⌛', unlockCost: 550, startSpell: 'stasis_volley',
    desc: 'Время. Замедление, эхо-копия, откат назад во времени.' },
  runes: { id: 'runes', name: 'Рунология', color: C.gold, icon: 'ᚱ', unlockCost: 550, startSpell: 'rune_turret',
    desc: 'Крепость. Ставь руны-турели и заманивай врагов в ловушки.' },
};

export const SCHOOL_ORDER: School[] = ['pyro', 'cryo', 'electro', 'necro', 'blood', 'chrono', 'runes'];
