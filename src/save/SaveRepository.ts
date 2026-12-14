import type { School } from '../data/schools';

export const SAVE_VERSION = 3;

export interface Settings {
  damageNumbers: boolean;
  haptics: boolean;
  screenShake: boolean;
  sound: boolean;
}

export interface SaveData {
  version: number;
  savedAt: number;
  essence: number;
  upgrades: Record<string, number>;
  unlockedSchools: School[];
  records: {
    bestTime: number;
    bestKills: number;
    bestLevel: number;
    totalKills: number;
    totalRuns: number;
    totalBosses: number;
    totalEssence: number;
  };
  stats: { killsBySchool: Partial<Record<School, number>> };
  achievements: string[];
  settings: Settings;
}

export interface RunResult {
  school: School;
  time: number;
  kills: number;
  level: number;
  bosses: number;
  coins: number;
  essence: number;
  build: { id: string; level: number }[];
  evolutions: string[];
  endedAt: number;
}

/**
 * Единая точка доступа к данным. Сейчас — локальная реализация,
 * позже ServerSaveRepository (Go-бэкенд, авторизация через initData, лидерборд)
 * реализует этот же интерфейс, и игровая логика не изменится.
 */
export interface SaveRepository {
  load(): Promise<SaveData>;
  save(data: SaveData): Promise<void>;
  submitRunResult(result: RunResult): Promise<void>;
  /** Локальная таблица лучших забегов (на сервере — общий лидерборд). */
  topRuns(): Promise<RunResult[]>;
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt: 0,
    essence: 0,
    upgrades: {},
    unlockedSchools: ['pyro', 'cryo', 'electro'],
    records: { bestTime: 0, bestKills: 0, bestLevel: 0, totalKills: 0, totalRuns: 0, totalBosses: 0, totalEssence: 0 },
    stats: { killsBySchool: {} },
    achievements: [],
    settings: { damageNumbers: true, haptics: true, screenShake: true, sound: true },
  };
}
