import { platform } from '../platform';
import { audio } from '../audio';
import { ACHIEVEMENTS } from '../data/achievements';
import { ESSENCE } from '../data/difficulty';
import { LocalSaveRepository } from './LocalSaveRepository';
import { defaultSave, type RunResult, type SaveData, type SaveRepository } from './SaveRepository';

/** Глобальное состояние профиля игрока поверх SaveRepository. */
class Profile {
  repo: SaveRepository = new LocalSaveRepository();
  data: SaveData = defaultSave();

  async init() {
    this.data = await this.repo.load();
    this.applySettings();
  }

  applySettings() {
    platform.setHapticsEnabled(this.data.settings.haptics);
    audio.setEnabled(this.data.settings.sound);
  }

  up(id: string): number { return this.data.upgrades[id] || 0; }

  commit() { return this.repo.save(this.data); }

  /**
   * Считает эссенцию, обновляет рекорды и достижения. Возвращает новые достижения.
   * cheated — в забеге нажимали отладочную панель: эссенция начисляется, а рекорды,
   * статистика, достижения и отправка результата пропускаются.
   */
  async finishRun(run: Omit<RunResult, 'essence' | 'endedAt'>, cheated = false): Promise<{ result: RunResult; newAch: string[]; achReward: number }> {
    const d = this.data;
    const greed = 1 + 0.1 * this.up('greed');
    const essence = Math.floor(
      (run.time / 60 * ESSENCE.perMinute + run.kills * ESSENCE.perKill + run.bosses * ESSENCE.perBoss + run.coins * ESSENCE.perCoin) * greed,
    );
    const result: RunResult = { ...run, essence, endedAt: Date.now() };
    d.essence += essence;
    if (cheated) {
      await this.commit();
      return { result, newAch: [], achReward: 0 };
    }
    d.records.totalEssence += essence;
    d.records.totalRuns++;
    d.records.totalKills += run.kills;
    d.records.totalBosses += run.bosses;
    d.records.bestTime = Math.max(d.records.bestTime, run.time);
    d.records.bestKills = Math.max(d.records.bestKills, run.kills);
    d.records.bestLevel = Math.max(d.records.bestLevel, run.level);
    d.stats.killsBySchool[run.school] = (d.stats.killsBySchool[run.school] || 0) + run.kills;

    const newAch: string[] = [];
    let achReward = 0;
    for (const a of ACHIEVEMENTS) {
      if (d.achievements.includes(a.id)) continue;
      if (a.check(d, result)) {
        d.achievements.push(a.id);
        d.essence += a.reward;
        achReward += a.reward;
        newAch.push(a.id);
      }
    }
    await this.commit();
    await this.repo.submitRunResult(result);
    return { result, newAch, achReward };
  }
}

export const profile = new Profile();
