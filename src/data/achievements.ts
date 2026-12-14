import { SCHOOL_ORDER } from './schools';
import type { SaveData } from '../save/SaveRepository';
import type { RunResult } from '../save/SaveRepository';

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  reward: number;
  /** Проверяется после каждого забега (save уже содержит обновлённую статистику). */
  check: (save: SaveData, run: RunResult) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_run', name: 'Первые шаги', desc: 'Сыграть первый забег', reward: 15, check: (s) => s.records.totalRuns >= 1 },
  { id: 'kills100', name: 'Разминка', desc: 'Убить 100 врагов за забег', reward: 20, check: (_, r) => r.kills >= 100 },
  { id: 'kills1000', name: 'Мясорубка', desc: 'Убить 1000 врагов за забег', reward: 80, check: (_, r) => r.kills >= 1000 },
  { id: 'survive5', name: 'Выживший', desc: 'Продержаться 5 минут', reward: 30, check: (_, r) => r.time >= 300 },
  { id: 'survive10', name: 'Ветеран', desc: 'Продержаться 10 минут', reward: 60, check: (_, r) => r.time >= 600 },
  { id: 'survive20', name: 'Бессмертный', desc: 'Продержаться 20 минут', reward: 200, check: (_, r) => r.time >= 1200 },
  { id: 'boss1', name: 'Цареубийца', desc: 'Убить босса', reward: 50, check: (_, r) => r.bosses >= 1 },
  { id: 'boss3', name: 'Гроза тиранов', desc: 'Убить 3 боссов за забег', reward: 150, check: (_, r) => r.bosses >= 3 },
  { id: 'level30', name: 'Архимаг', desc: 'Достичь 30 уровня', reward: 80, check: (_, r) => r.level >= 30 },
  { id: 'evolve', name: 'Алхимик', desc: 'Получить эволюцию заклинания', reward: 60, check: (_, r) => r.evolutions.length > 0 },
  { id: 'necro1000', name: 'Повелитель мёртвых', desc: 'Убить 1000 врагов некромантом (всего)', reward: 100, check: (s) => (s.stats.killsBySchool.necro || 0) >= 1000 },
  { id: 'pyro5000', name: 'Поджигатель', desc: 'Убить 5000 врагов пиромантом (всего)', reward: 120, check: (s) => (s.stats.killsBySchool.pyro || 0) >= 5000 },
  { id: 'blood_edge', name: 'На лезвии', desc: 'Магией крови продержаться 8 минут', reward: 90, check: (_, r) => r.school === 'blood' && r.time >= 480 },
  { id: 'all_schools', name: 'Многогранник', desc: 'Открыть все школы магии', reward: 200, check: (s) => s.unlockedSchools.length >= SCHOOL_ORDER.length },
];
