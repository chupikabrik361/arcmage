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
    desc: 'Скелеты горят, поджигают врагов и взрываются при гибели. Шанс и лимит выше.',
    flags: { raise_dead: ['flaming'] } },
  { id: 'absolute_zero', name: 'Абсолютный ноль', a: 'frost_ring', b: 'time_bubble',
    desc: 'Раз в 16 с всё на экране замерзает на 3 с, вражеские снаряды рассыпаются.',
    flags: {}, addSpell: 'absolute_zero' },
  { id: 'tesla_runes', name: 'Тесла-руны', a: 'chain_lightning', b: 'rune_turret',
    desc: 'Руны-турели бьют цепными молниями.',
    flags: { rune_turret: ['tesla'] } },
  { id: 'time_loop', name: 'Петля времени', a: 'blink', b: 'rewind',
    desc: 'Скачок вдвое чаще, а в точке старта через секунду взрывается временной разлом. Откат вдвое чаще.',
    flags: { blink: ['loop'], rewind: ['loop'] } },
  { id: 'blood_harvest', name: 'Кровавая жатва', a: 'corpse_explosion', b: 'blood_nova',
    desc: 'Взрывы трупов лечат мага, кровавая волна больше не стоит здоровья.',
    flags: { corpse_explosion: ['harvest'], blood_nova: ['free'] } },
  { id: 'ice_fortress', name: 'Ледяная крепость', a: 'ice_wall', b: 'beacon_rune',
    desc: 'Маяк окружён кольцом ледяных стен и замораживает подошедших врагов.',
    flags: { beacon_rune: ['frozen'] } },
  { id: 'plague_feast', name: 'Чумной пир', a: 'wither_aura', b: 'vampirism',
    desc: 'Аура на треть шире, а её урон лечит втрое эффективнее.',
    flags: { wither_aura: ['feast'] } },
  { id: 'inferno_lance', name: 'Кипящая кровь', a: 'blood_lance', b: 'flame_trail',
    desc: 'Кровавые копья поджигают и оставляют огненный след на пути.',
    flags: { blood_lance: ['boiling'] } },
];
