import { platform } from '../platform';
import { defaultSave, type RunResult, type SaveData, type SaveRepository } from './SaveRepository';
import { migrate } from './migrations';

const LS_KEY = 'archimage_save';
const LS_RUNS = 'archimage_runs';
const CLOUD_PREFIX = 'save_';
/** Значение в Telegram CloudStorage ограничено 4096 символами — режем JSON на куски. */
const CHUNK = 3800;
const MAX_CHUNKS = 16;

/**
 * Хранит прогресс в Telegram CloudStorage (если доступен) и всегда дублирует в localStorage.
 * При загрузке берётся более свежая копия (по savedAt).
 */
export class LocalSaveRepository implements SaveRepository {
  async load(): Promise<SaveData> {
    let local: SaveData | null = null;
    try {
      const s = localStorage.getItem(LS_KEY);
      if (s) local = migrate(JSON.parse(s));
    } catch { local = null; }

    let cloud: SaveData | null = null;
    if (platform.hasCloudStorage()) {
      try {
        const head = await platform.cloudGetItems([CLOUD_PREFIX + 'n']);
        const n = parseInt(head[CLOUD_PREFIX + 'n'] || '0', 10);
        if (n > 0 && n <= MAX_CHUNKS) {
          const keys = Array.from({ length: n }, (_, i) => CLOUD_PREFIX + i);
          const parts = await platform.cloudGetItems(keys);
          const json = keys.map((k) => parts[k] || '').join('');
          cloud = migrate(JSON.parse(json));
        }
      } catch (e) {
        console.warn('[save] cloud load failed', e);
      }
    }
    if (local && cloud) return cloud.savedAt >= local.savedAt ? cloud : local;
    return cloud || local || defaultSave();
  }

  async save(data: SaveData): Promise<void> {
    data.savedAt = Date.now();
    const json = JSON.stringify(data);
    try { localStorage.setItem(LS_KEY, json); } catch { /* приватный режим и т.п. */ }
    if (platform.hasCloudStorage()) {
      try {
        const chunks: string[] = [];
        for (let i = 0; i < json.length; i += CHUNK) chunks.push(json.slice(i, i + CHUNK));
        if (chunks.length > MAX_CHUNKS) throw new Error('save too big');
        await Promise.all(chunks.map((c, i) => platform.cloudSetItem(CLOUD_PREFIX + i, c)));
        await platform.cloudSetItem(CLOUD_PREFIX + 'n', String(chunks.length));
      } catch (e) {
        console.warn('[save] cloud save failed', e);
      }
    }
  }

  async submitRunResult(result: RunResult): Promise<void> {
    const runs = await this.topRuns();
    runs.push(result);
    runs.sort((a, b) => b.time - a.time || b.kills - a.kills);
    try { localStorage.setItem(LS_RUNS, JSON.stringify(runs.slice(0, 10))); } catch { /* noop */ }
  }

  async topRuns(): Promise<RunResult[]> {
    try { return JSON.parse(localStorage.getItem(LS_RUNS) || '[]'); } catch { return []; }
  }
}
