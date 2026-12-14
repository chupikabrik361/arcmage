/**
 * Эволюции: два заклинания из разных школ на 5-м уровне дают шанс выпасть карточке эволюции.
 * Родительские заклинания остаются, но получают флаг (меняющий поведение),
 * а иногда добавляется отдельное новое заклинание (addSpell).
 */
export interface EvolutionConfig {
  id: string;
  name: string;
  desc: string;
  a: string;
  b: string;
  /** Флаги, которые выставляются заклинаниям-родителям: { spellId: [flag, ...] } */
  flags: Record<string, string[]>;
  addSpell?: string;
}

export const EVOLUTIONS: EvolutionConfig[] = [
  { id: 'burning_skeletons', name: 'Пылающие скелеты', a: 'fireball', b: 'raise_dead',
    desc: 'Скелеты горят, поджигают врагов и взрываются при гибели. Их становится больше.',
    flags: { raise_dead: ['flaming'] } },
  { id: 'absolute_zero', name: 'Абсолютный ноль', a: 'frost_ring', b: 'time_bubble',
    desc: 'Время от времени всё на экране замерзает, а вражеские снаряды рассыпаются.',
    flags: {}, addSpell: 'absolute_zero' },
  { id: 'tesla_runes', name: 'Тесла-руны', a: 'chain_lightning', b: 'rune_turret',
    desc: 'Руны-турели бьют цепными молниями.',
    flags: { rune_turret: ['tesla'] } },
  { id: 'time_loop', name: 'Петля времени', a: 'blink', b: 'rewind',
    desc: 'Скачок и откат намного чаще, а там, откуда ты прыгнул, взрывается временной разлом.',
    flags: { blink: ['loop'], rewind: ['loop'] } },
  { id: 'blood_harvest', name: 'Кровавая жатва', a: 'corpse_explosion', b: 'blood_nova',
    desc: 'Взрывы трупов лечат мага, кровавая волна больше не стоит здоровья.',
    flags: { corpse_explosion: ['harvest'], blood_nova: ['free'] } },
  { id: 'ice_fortress', name: 'Ледяная крепость', a: 'ice_wall', b: 'beacon_rune',
    desc: 'Маяк окружён кольцом ледяных стен, замораживает и жжёт подошедших врагов.',
    flags: { beacon_rune: ['frozen'] } },
  { id: 'plague_feast', name: 'Чумной пир', a: 'wither_aura', b: 'vampirism',
    desc: 'Аура шире и злее, а её гниль щедро лечит мага.',
    flags: { wither_aura: ['feast'] } },
  { id: 'inferno_lance', name: 'Кипящая кровь', a: 'blood_lance', b: 'flame_trail',
    desc: 'Кровавые копья поджигают и оставляют огненный след на пути.',
    flags: { blood_lance: ['boiling'] } },
  { id: 'fire_tornado', name: 'Огненный смерч', a: 'whirlwind', b: 'fireball',
    desc: 'Смерчи вспыхивают пламенем и поджигают всех, кого раскидывают.',
    flags: { whirlwind: ['fire'] } },
  { id: 'prism', name: 'Призма', a: 'sun_ray', b: 'chain_lightning',
    desc: 'Луч солнца расщепляется: летит сразу веер лучей.',
    flags: { sun_ray: ['prism'] } },
  { id: 'shadow_legion', name: 'Легион теней', a: 'void_rift', b: 'raise_dead',
    desc: 'Враги, погибшие в разломе, встают скелетами-союзниками.',
    flags: { void_rift: ['legion'] } },
];

/**
 * Мастерство школы: награда за билд из одной школы. Когда у мага `need` заклинаний (и пассивок) одной школы
 * прокачаны до 5-го уровня, выпадает карточка мастерства этой школы. Ступени копятся.
 * dmg — прибавка к урону всех заклинаний школы, cd — насколько чаще они срабатывают.
 */
export const MASTERY = [
  { need: 2, dmg: 0.3, cd: 0, desc: 'Все заклинания школы бьют заметно сильнее.' },
  { need: 4, dmg: 0.4, cd: 0.2, desc: 'Все заклинания школы бьют ещё сильнее и срабатывают чаще.' },
];

/** Суммарный бонус урона и ускорения для ступени мастерства. */
export function masteryDmg(tier: number) { let d = 0; for (let i = 0; i < tier; i++) d += MASTERY[i].dmg; return d; }
export function masteryCd(tier: number) { let c = 0; for (let i = 0; i < tier; i++) c += MASTERY[i].cd; return c; }
