// Theme selection (F26-U05). The `theme` attribute of <draqen-app> maps to `data-theme` on the app root
// (.dq-root); tokens.css does the rest. No React here: the binding is plain DOM + matchMedia.

import { suppressBranding } from './branding.js';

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

/** Safari before 14 only has the deprecated addListener/removeListener. @param {MediaQueryList | undefined} mq @param {() => void} fn */
function listen(mq, fn) {
  if (typeof mq?.addEventListener === 'function') mq.addEventListener('change', fn);
  else mq?.addListener?.(fn);
}

/** @param {MediaQueryList | undefined} mq @param {() => void} fn */
function unlisten(mq, fn) {
  if (typeof mq?.removeEventListener === 'function') mq.removeEventListener('change', fn);
  else mq?.removeListener?.(fn);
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
    const resolved = resolveTheme(current, state);
    root.setAttribute('data-theme', resolved);
    suppressBranding(root, resolved === 'high-contrast' || state.forced);
  };
  for (const [, mq] of lists) listen(mq, apply);
  apply();
  return {
    set(next) {
      current = normalizeTheme(next);
      apply();
    },
    dispose() {
      for (const [, mq] of lists) unlisten(mq, apply);
    },
  };
}

export const DENSITIES = ['compact', 'comfortable'];

/** @param {string | null | undefined} value @returns {'compact'|'comfortable'} */
export const normalizeDensity = (value) => (value === 'comfortable' ? 'comfortable' : 'compact');
