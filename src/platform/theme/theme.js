// Theme selection (F26-U05). The `theme` attribute of <draqen-app> maps to `data-theme` on the app root
// (.dq-root); tokens.css does the rest. No React here: the binding is plain DOM + matchMedia.

export const THEME_SETTINGS = ['system', 'light', 'dark', 'high-contrast'];
const QUERIES = {
  dark: '(prefers-color-scheme: dark)',
  more: '(prefers-contrast: more)',
  forced: '(forced-colors: active)',
};

/** @param {string | null | undefined} value @returns {'system'|'light'|'dark'|'high-contrast'} unknown values and `auto` mean system */
export function normalizeTheme(value) {
  const v = THEME_SETTINGS.find((t) => t === value);
  return /** @type {'system'|'light'|'dark'|'high-contrast'} */ (v ?? 'system');
}

/**
 * The concrete theme for a setting. `system` follows the OS: more contrast or forced colours wins over
 * dark, because the user asked for it explicitly (there is no high-contrast dark theme yet, see README).
 * @param {string} setting @param {{ dark?: boolean, more?: boolean, forced?: boolean }} [env]
 * @returns {'light'|'dark'|'high-contrast'}
 */
export function resolveTheme(setting, env = {}) {
  const s = normalizeTheme(setting);
  if (s !== 'system') return s;
  if (env.more || env.forced) return 'high-contrast';
  return env.dark ? 'dark' : 'light';
}

/**
 * Keep `data-theme` on `root` in sync with a setting and, for `system`, with the OS preferences.
 * @param {HTMLElement} root @param {string | null} setting @param {typeof globalThis} [env]
 * @returns {{ set(setting: string | null): void, dispose(): void }}
 */
export function bindTheme(root, setting, env = globalThis) {
  let current = normalizeTheme(setting);
  const lists = /** @type {[string, MediaQueryList | undefined][]} */ (
    Object.entries(QUERIES).map(([key, q]) => [key, env.matchMedia?.(q)])
  );
  const apply = () => {
    const state = Object.fromEntries(lists.map(([k, mq]) => [k, Boolean(mq?.matches)]));
    root.setAttribute('data-theme', resolveTheme(current, state));
  };
  for (const [, mq] of lists) mq?.addEventListener?.('change', apply);
  apply();
  return {
    set(next) {
      current = normalizeTheme(next);
      apply();
    },
    dispose() {
      for (const [, mq] of lists) mq?.removeEventListener?.('change', apply);
    },
  };
}

export const DENSITIES = ['compact', 'comfortable'];

/** @param {string | null | undefined} value @returns {'compact'|'comfortable'} */
export const normalizeDensity = (value) => (value === 'comfortable' ? 'comfortable' : 'compact');
