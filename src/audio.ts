/**
 * Заглушка звукового модуля. Интерфейс уже используется игрой,
 * позже сюда добавим синтез звуков через WebAudio (без внешних файлов).
 */
export type SoundId =
  | 'hit' | 'kill' | 'pickup' | 'levelup' | 'hurt' | 'death'
  | 'boss' | 'cast_fire' | 'cast_ice' | 'cast_zap' | 'click';

let enabled = true;
let ctx: AudioContext | null = null;

export const audio = {
  /** Вызвать по первому пользовательскому жесту (политика автоплея). */
  unlock() {
    if (ctx) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    } catch { ctx = null; }
  },
  setEnabled(v: boolean) { enabled = v; },
  play(_id: SoundId) {
    if (!enabled || !ctx) return;
    // TODO: процедурные звуки через OscillatorNode/GainNode.
  },
};
