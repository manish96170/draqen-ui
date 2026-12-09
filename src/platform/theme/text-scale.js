// User text size (F26-U43): three steps scale `--dq-font-scale`, which every rem text token and the
// density sizes multiply. Pure API: persistence is an injected adapter (prefs come in a later PR).

export const TEXT_SCALES = Object.freeze({ small: 0.875, medium: 1, large: 1.125 });
export const DEFAULT_TEXT_SCALE = 'medium';

/** @typedef {keyof typeof TEXT_SCALES} TextScaleStep */
/** @typedef {{ get(): string | null | undefined, set(value: string): void }} TextScaleAdapter */

/** @param {unknown} v @returns {v is TextScaleStep} */
export const isTextScaleStep = (v) => typeof v === 'string' && Object.hasOwn(TEXT_SCALES, v);

/** In-memory adapter: the default until prefs persistence exists. @param {string} [initial] @returns {TextScaleAdapter} */
export function createMemoryAdapter(initial) {
  let value = initial ?? null;
  return {
    get: () => value,
    set(v) {
      value = v;
    },
  };
}

const memory = createMemoryAdapter();

/** @param {TextScaleAdapter} [adapter] @returns {TextScaleStep} the stored step; unknown or missing values give `medium` */
export function getTextScale(adapter = memory) {
  const v = adapter.get();
  return isTextScaleStep(v) ? v : DEFAULT_TEXT_SCALE;
}

/**
 * Store a step and, when `root` is given, apply it. Throws on an unknown step.
 * @param {string} step @param {TextScaleAdapter} [adapter] @param {HTMLElement | null} [root]
 */
export function setTextScale(step, adapter = memory, root = null) {
  if (!isTextScaleStep(step))
    throw new RangeError(`text scale must be one of ${Object.keys(TEXT_SCALES).join(', ')}`);
  adapter.set(step);
  if (root) applyTextScale(root, step);
}

/** @param {HTMLElement} root @param {string} step */
export function applyTextScale(root, step) {
  const scale = TEXT_SCALES[isTextScaleStep(step) ? step : DEFAULT_TEXT_SCALE];
  root.style.setProperty('--dq-font-scale', String(scale), 'important');
}
