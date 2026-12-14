/* eslint-disable @typescript-eslint/no-explicit-any */
import { SAVE_VERSION, defaultSave, type SaveData } from './SaveRepository';

/**
 * Миграции схемы: ключ — версия, ИЗ которой мигрируем.
 * Добавляя поле в SaveData: увеличьте SAVE_VERSION и добавьте шаг сюда.
 */
const MIGRATIONS: Record<number, (d: any) => any> = {
  // v1 -> v2: добавлены настройки тряски и звука
  1: (d) => ({ ...d, settings: { screenShake: true, sound: true, ...(d.settings || {}) }, version: 2 }),
  // v2 -> v3: статистика убийств по школам и общая эссенция
  2: (d) => ({
    ...d,
    stats: { killsBySchool: {}, ...(d.stats || {}) },
    records: { totalEssence: 0, ...(d.records || {}) },
    version: 3,
  }),
  // v3 -> v4: улучшение «Быстрый шаг» (скорость) заменено на «Широкий жест» (область) — уровни переносятся
  3: (d) => {
    const up = { ...(d.upgrades || {}) };
    if (up.speed) { up.area = Math.max(up.area || 0, up.speed); delete up.speed; }
    return { ...d, upgrades: up, version: 4 };
  },
};

export function migrate(raw: any): SaveData {
  if (!raw || typeof raw !== 'object') return defaultSave();
  let d = raw;
  let v = typeof d.version === 'number' ? d.version : 1;
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) break;
    d = step(d);
    v = d.version;
  }
  // Дозаполняем отсутствующие поля значениями по умолчанию.
  const def = defaultSave();
  return {
    ...def,
    ...d,
    records: { ...def.records, ...(d.records || {}) },
    settings: { ...def.settings, ...(d.settings || {}) },
    stats: { killsBySchool: { ...(d.stats?.killsBySchool || {}) } },
    upgrades: { ...(d.upgrades || {}) },
    unlockedSchools: Array.isArray(d.unlockedSchools) && d.unlockedSchools.length ? d.unlockedSchools : def.unlockedSchools,
    achievements: Array.isArray(d.achievements) ? d.achievements : [],
    version: SAVE_VERSION,
  };
}
