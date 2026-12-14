import { C } from '../gfx/palette';
import { CARD_WEIGHTS } from '../data/difficulty';
import { EVOLUTIONS, MASTERY } from '../data/evolutions';
import { MAX_PASSIVES, MAX_SPELLS, PASSIVES, PASSIVE_BY_ID, type StatKey } from '../data/passives';
import { SCHOOLS, type School } from '../data/schools';
import { MAX_SPELL_LEVEL, SPELLS, SPELL_BY_ID } from '../data/spells';
import type { GameScene } from '../scenes/GameScene';

export type Card =
  | { kind: 'spell'; id: string; next: number }
  | { kind: 'passive'; id: StatKey; next: number }
  | { kind: 'evolution'; id: string }
  | { kind: 'mastery'; school: School; tier: number }
  | { kind: 'heal' }
  | { kind: 'gold' };

export interface CardView {
  title: string;
  sub: string;
  desc: string;
  color: number;
  icon: string;
  badge: string;
}

/** Сформировать N карточек повышения уровня. */
export function rollCards(w: GameScene, n: number, unlocked: School[]): Card[] {
  const pool: { card: Card; weight: number }[] = [];
  const spellCount = w.spells.filter((s) => !s.cfg.tags.includes('evolution')).length;

  for (const s of w.spells) {
    if (s.cfg.tags.includes('evolution')) continue;
    if (s.level < MAX_SPELL_LEVEL) pool.push({ card: { kind: 'spell', id: s.id, next: s.level + 1 }, weight: CARD_WEIGHTS.spellUpgrade });
  }
  if (spellCount < MAX_SPELLS) {
    for (const cfg of SPELLS) {
      if (cfg.tags.includes('evolution') || w.spellMap.has(cfg.id) || !unlocked.includes(cfg.school)) continue;
      // своя школа чаще, но остальные открытые тоже выпадают (для гибридов и эволюций)
      const wgt = cfg.school === w.school ? CARD_WEIGHTS.spellNewOwnSchool : CARD_WEIGHTS.spellNewOtherSchool;
      pool.push({ card: { kind: 'spell', id: cfg.id, next: 1 }, weight: wgt });
    }
  }
  for (const p of PASSIVES) {
    const lvl = w.passives.get(p.id) || 0;
    if (lvl >= MAX_SPELL_LEVEL) continue;
    if (lvl === 0 && w.passives.size >= MAX_PASSIVES) continue;
    pool.push({ card: { kind: 'passive', id: p.id, next: lvl + 1 }, weight: lvl > 0 ? CARD_WEIGHTS.passiveUpgrade : CARD_WEIGHTS.passiveNew });
  }
  for (const m of eligibleMastery(w)) pool.push({ card: m, weight: CARD_WEIGHTS.evolution + w.stats.luck * 10 });
  for (const ev of eligibleEvolutions(w)) pool.push({ card: { kind: 'evolution', id: ev }, weight: CARD_WEIGHTS.evolution + w.stats.luck * 10 });

  const out: Card[] = [];
  // хотя бы одно улучшение уже взятого заклинания, если такое есть
  const upgrades = pool.filter((p) => p.card.kind === 'spell' && p.card.next > 1);
  if (upgrades.length) {
    const pick = upgrades[(Math.random() * upgrades.length) | 0];
    out.push(pick.card);
    pool.splice(pool.indexOf(pick), 1);
  }
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, b) => a + b.weight, 0);
    let r = Math.random() * total;
    let idx = 0;
    for (; idx < pool.length - 1; idx++) { r -= pool[idx].weight; if (r <= 0) break; }
    out.push(pool[idx].card);
    pool.splice(idx, 1);
  }
  if (out.length < n) out.push({ kind: 'heal' });
  if (out.length < n) out.push({ kind: 'gold' });
  // гарантированное улучшение не всегда первое
  for (let i = out.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Карточки мастерства школы, которые сейчас можно получить. */
export function eligibleMastery(w: GameScene): Card[] {
  const maxed = new Map<School, number>();
  for (const s of w.spells) {
    if (s.cfg.tags.includes('evolution') || s.level < MAX_SPELL_LEVEL) continue;
    maxed.set(s.school, (maxed.get(s.school) || 0) + 1);
  }
  const out: Card[] = [];
  for (const [school, n] of maxed) {
    const tier = w.mastery.get(school) || 0;
    if (tier < MASTERY.length && n >= MASTERY[tier].need) out.push({ kind: 'mastery', school, tier: tier + 1 });
  }
  return out;
}

export function eligibleEvolutions(w: GameScene): string[] {
  return EVOLUTIONS.filter((ev) => {
    if (w.evolutions.includes(ev.id)) return false;
    const a = w.spellMap.get(ev.a), b = w.spellMap.get(ev.b);
    return !!a && !!b && a.level >= MAX_SPELL_LEVEL && b.level >= MAX_SPELL_LEVEL;
  }).map((e) => e.id);
}

export function describeCard(c: Card): CardView {
  switch (c.kind) {
    case 'spell': {
      const cfg = SPELL_BY_ID[c.id];
      const sch = SCHOOLS[cfg.school];
      return {
        title: cfg.name,
        sub: c.next === 1 ? 'Новое!' : `Уровень ${c.next}`,
        desc: c.next === 1 ? cfg.desc : cfg.levels[c.next - 1],
        color: sch.color, icon: sch.icon, badge: sch.name,
      };
    }
    case 'passive': {
      const p = PASSIVE_BY_ID[c.id];
      return { title: p.name, sub: c.next === 1 ? 'Новое!' : `Уровень ${c.next}`, desc: p.fmt(p.values[c.next - 1]), color: C.light, icon: p.icon, badge: 'Пассивка' };
    }
    case 'mastery': {
      const sch = SCHOOLS[c.school];
      return { title: `Мастерство: ${sch.name}`, sub: c.tier > 1 ? 'МАСТЕРСТВО II' : 'МАСТЕРСТВО', desc: MASTERY[c.tier - 1].desc, color: sch.color, icon: sch.icon, badge: 'Награда за верность школе' };
    }
    case 'evolution': {
      const ev = EVOLUTIONS.find((e) => e.id === c.id)!;
      return { title: ev.name, sub: 'ЭВОЛЮЦИЯ', desc: ev.desc, color: C.gold, icon: '✦', badge: `${SPELL_BY_ID[ev.a].name} + ${SPELL_BY_ID[ev.b].name}` };
    }
    case 'heal':
      return { title: 'Целебный эликсир', sub: '', desc: 'Залечивает часть ран', color: C.blood, icon: '⚗', badge: 'Расходник' };
    case 'gold':
      return { title: 'Горсть монет', sub: '', desc: 'Немного монет в копилку эссенции', color: C.amber, icon: '◉', badge: 'Расходник' };
  }
}
