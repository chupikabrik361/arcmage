/**
 * Обёртка над Telegram.WebApp. Все обращения к Telegram идут только через этот модуль,
 * чтобы игра работала и в обычном браузере (фолбэки на no-op / localStorage).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'error';

const tg: any = (window as any).Telegram?.WebApp;

/** true, только если мы реально внутри клиента Telegram (а не просто загрузили SDK в браузере). */
export const isTelegram: boolean = !!(tg && tg.platform && tg.platform !== 'unknown');

let hapticsEnabled = true;
const visibilityHandlers: Array<(hidden: boolean) => void> = [];
const resizeHandlers: Array<() => void> = [];

function versionAtLeast(v: string): boolean {
  try {
    return !!(isTelegram && tg.isVersionAtLeast && tg.isVersionAtLeast(v));
  } catch {
    return false;
  }
}

function applySafeArea() {
  const root = document.documentElement.style;
  let top = 0, bottom = 0, left = 0, right = 0;
  if (isTelegram) {
    const sa = tg.safeAreaInset || {};
    const ca = tg.contentSafeAreaInset || {};
    top = (sa.top || 0) + (ca.top || 0);
    bottom = (sa.bottom || 0) + (ca.bottom || 0);
    left = (sa.left || 0) + (ca.left || 0);
    right = (sa.right || 0) + (ca.right || 0);
  }
  // env() из CSS тоже учитываем: берём максимум в style.css через max().
  root.setProperty('--tg-safe-top', `${top}px`);
  root.setProperty('--tg-safe-bottom', `${bottom}px`);
  root.setProperty('--tg-safe-left', `${left}px`);
  root.setProperty('--tg-safe-right', `${right}px`);
}

function applyTheme() {
  const root = document.documentElement.style;
  const p = (isTelegram && tg.themeParams) || {};
  const set = (name: string, val: string | undefined, fallback: string) => root.setProperty(name, val || fallback);
  set('--ui-bg', p.bg_color, '#12121f');
  set('--ui-bg2', p.secondary_bg_color, '#1c1c30');
  set('--ui-text', p.text_color, '#e8e8f4');
  set('--ui-hint', p.hint_color, '#8a8aa8');
  set('--ui-button', p.button_color, '#7b4dff');
  set('--ui-button-text', p.button_text_color, '#ffffff');
  set('--ui-accent', p.accent_text_color || p.link_color, '#b08bff');
}

export const platform = {
  isTelegram,

  init() {
    applyTheme();
    applySafeArea();
    if (isTelegram) {
      try { tg.ready(); } catch { /* noop */ }
      try { tg.expand(); } catch { /* noop */ }
      if (versionAtLeast('7.7') && typeof tg.disableVerticalSwipes === 'function') {
        try { tg.disableVerticalSwipes(); } catch { /* noop */ }
      }
      if (versionAtLeast('6.1')) {
        try { tg.setHeaderColor?.('#0b0b14'); tg.setBackgroundColor?.('#0b0b14'); } catch { /* noop */ }
      }
      const onEvt = (name: string, fn: () => void) => { try { tg.onEvent(name, fn); } catch { /* noop */ } };
      onEvt('themeChanged', applyTheme);
      onEvt('safeAreaChanged', applySafeArea);
      onEvt('contentSafeAreaChanged', applySafeArea);
      onEvt('viewportChanged', () => resizeHandlers.forEach((h) => h()));
      onEvt('deactivated', () => visibilityHandlers.forEach((h) => h(true)));
      onEvt('activated', () => visibilityHandlers.forEach((h) => h(false)));
    }
    document.addEventListener('visibilitychange', () => {
      visibilityHandlers.forEach((h) => h(document.hidden));
    });
    window.addEventListener('blur', () => visibilityHandlers.forEach((h) => h(true)));
  },

  setHapticsEnabled(v: boolean) { hapticsEnabled = v; },

  haptic(kind: HapticKind) {
    if (!hapticsEnabled) return;
    if (isTelegram && tg.HapticFeedback && versionAtLeast('6.1')) {
      try {
        if (kind === 'success' || kind === 'error') tg.HapticFeedback.notificationOccurred(kind);
        else tg.HapticFeedback.impactOccurred(kind);
      } catch { /* noop */ }
      return;
    }
    // Фолбэк для мобильного браузера.
    if (navigator.vibrate) {
      const ms = kind === 'light' ? 10 : kind === 'medium' ? 25 : 60;
      try { navigator.vibrate(ms); } catch { /* noop */ }
    }
  },

  /** Подтверждение закрытия: включаем во время забега, выключаем в меню. */
  setClosingConfirmation(on: boolean) {
    if (!isTelegram || !versionAtLeast('6.2')) return;
    try { on ? tg.enableClosingConfirmation() : tg.disableClosingConfirmation(); } catch { /* noop */ }
  },

  onVisibilityChange(fn: (hidden: boolean) => void) { visibilityHandlers.push(fn); },
  onResize(fn: () => void) { resizeHandlers.push(fn); window.addEventListener('resize', fn); },

  /** Данные для будущей серверной авторизации (Go-бэкенд проверяет подпись initData). */
  initData(): string { return isTelegram ? tg.initData || '' : ''; },
  user(): { id?: number; first_name?: string; username?: string } | null {
    return isTelegram ? tg.initDataUnsafe?.user || null : null;
  },

  // ---- CloudStorage ----
  hasCloudStorage(): boolean { return isTelegram && !!tg.CloudStorage && versionAtLeast('6.9'); },

  cloudGetItems(keys: string[]): Promise<Record<string, string>> {
    return new Promise((resolve, reject) => {
      try {
        tg.CloudStorage.getItems(keys, (err: unknown, values: Record<string, string>) => {
          if (err) reject(err); else resolve(values || {});
        });
      } catch (e) { reject(e); }
    });
  },

  cloudSetItem(key: string, value: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        tg.CloudStorage.setItem(key, value, (err: unknown) => (err ? reject(err) : resolve()));
      } catch (e) { reject(e); }
    });
  },
};
