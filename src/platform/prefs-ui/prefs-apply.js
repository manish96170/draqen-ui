// Applies the effective prefs to the running app at once (no reload): theme, density, text size, language, time zone
// and number format. A key that only has its default (`sources[key] === 'default'`) does not override the host: the
// host's `theme` and `density` attributes and the negotiated language stay in charge until somebody sets a value.
import {
  applyTextScale,
  DEFAULT_TEXT_SCALE,
  isTextScaleStep,
} from '@/platform/theme/text-scale.js';
import { normalizeDensity } from '@/platform/theme/theme.js';

/** @param {import('./prefs-edits.js').PrefsSnapshot} s @param {string} key @returns {any} the value, or undefined while it is only the default */
const chosen = (s, key) => (s.sources[key] === 'default' ? undefined : s.effective[key]);

/** @param {import('./prefs-edits.js').PrefsSnapshot} s @param {string | null | undefined} host the host's theme attribute */
export function themeOf(s, host) {
  if (s.effective.high_contrast === true) return 'high-contrast';
  const theme = chosen(s, 'theme');
  return ['light', 'dark', 'system'].includes(theme) ? theme : (host ?? null);
}

/** @param {import('./prefs-edits.js').PrefsSnapshot} s @param {string | null | undefined} host */
export const densityOf = (s, host) =>
  normalizeDensity(
    ['compact', 'comfortable'].includes(chosen(s, 'density')) ? chosen(s, 'density') : host,
  );

/** @param {HTMLElement} rootEl @param {import('./prefs-edits.js').PrefsSnapshot} s */
function applyFlags(rootEl, s) {
  const step = chosen(s, 'font_size');
  applyTextScale(rootEl, isTextScaleStep(step) ? step : DEFAULT_TEXT_SCALE);
  rootEl.style.setProperty('--dq-focus-width', s.effective.focus_ring === 'strong' ? '3px' : '2px');
  if (s.effective.larger_targets === true) rootEl.style.setProperty('--dq-hit-min', '44px');
  else rootEl.style.removeProperty('--dq-hit-min');
  const reduce = s.effective.reduce_motion === true;
  rootEl.setAttribute('data-motion', reduce ? 'reduce' : 'system');
  for (const name of ['fast', 'base', 'slow', 'layout', 'page']) {
    if (reduce) rootEl.style.setProperty(`--dq-dur-${name}`, '1ms');
    else rootEl.style.removeProperty(`--dq-dur-${name}`);
  }
}

/**
 * Applies now and on every change of the prefs client. `apply` re-runs it (call it when the host attributes change).
 * @param {{ client: import('./prefs-client.js').PrefsClient, rootEl: HTMLElement, theme: { set(t: string | null): void },
 *   i18n: import('@/platform/i18n/runtime.js').I18n, host: () => { theme: string | null, density: string | null } }} o
 */
export function bindPrefs({ client, rootEl, theme, i18n, host }) {
  let lastLang = '';
  let lastFormat = '';
  const apply = () => {
    const s = client.getSnapshot();
    const h = host();
    theme.set(themeOf(s, h.theme));
    rootEl.setAttribute('data-density', densityOf(s, h.density));
    applyFlags(rootEl, s);
    const zone = chosen(s, 'timezone');
    const fmt = chosen(s, 'number_format');
    const formatLocale = typeof fmt === 'string' && fmt !== 'locale' ? fmt : undefined;
    const timeZone = typeof zone === 'string' ? zone : undefined;
    const sig = `${timeZone}|${formatLocale}`;
    if (sig !== lastFormat) {
      lastFormat = sig;
      i18n.setFormat({ timeZone, formatLocale });
    }
    const lang = chosen(s, 'ui_language');
    if (typeof lang === 'string' && lang !== lastLang) {
      lastLang = lang;
      // Always asked, even for the current language: the runtime lets the newest call win, so going back to the
      // current language cancels a slower switch that is still loading.
      void i18n.setLocale(lang);
    }
  };
  apply();
  return { apply, dispose: client.subscribe(apply) };
}
