// Pure model of `GET/PATCH /v1/me/prefs` (F26 9.10, contract `PrefsView` / `PrefsPatch`): which keys exist, which
// values are valid, and what the server does with a patch (null resets, locked keys and stale versions fail).
// The in-memory adapter and the mock server share this file so the two cannot drift. No React, no DOM.

const ENUMS = /** @type {Record<string, readonly string[]>} */ ({
  theme: ['light', 'dark', 'system', 'host'],
  density: ['compact', 'comfortable'],
  font_size: ['small', 'medium', 'large'],
  date_format: ['locale', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'],
  time_format: ['locale', '12h', '24h'],
  focus_ring: ['default', 'strong'],
  default_home: ['inbox', 'my_issues', 'team', 'dashboard', 'saved_view'],
  comment_submit_key: ['enter', 'mod_enter'],
  default_issue_layout: ['list', 'board', 'timeline', 'table'],
  translate_mode: ['off', 'on_demand', 'auto'],
});
const BOOLEANS = [
  'pointer_cursor',
  'underline_links',
  'reduce_motion',
  'high_contrast',
  'larger_targets',
  'disable_single_key_shortcuts',
  'auto_assign_on_create',
  'auto_assign_on_start',
  'emoji_conversion',
  'open_links_same_tab',
  'remember_last_type_team',
  'show_original',
];
const STRINGS = ['ui_language', 'timezone', 'number_format', 'translate_to', 'default_home_ref_id'];
const OBJECTS = ['shortcut_overrides', 'shell_layout', 'custom_theme'];

export const PREF_KEYS = Object.freeze([
  ...Object.keys(ENUMS),
  ...BOOLEANS,
  ...STRINGS,
  ...OBJECTS,
  'first_weekday',
]);

/** Values of the workspace defaults used by the mock (the server resolves the real chain). */
export const PREF_DEFAULTS = Object.freeze({
  theme: 'system',
  density: 'compact',
  font_size: 'medium',
  ui_language: 'en',
  date_format: 'locale',
  time_format: 'locale',
  number_format: 'locale',
  focus_ring: 'default',
  default_home: 'inbox',
  comment_submit_key: 'mod_enter',
  translate_mode: 'off',
});

/** @param {string} key @param {unknown} value @returns {boolean} null (reset) is always valid */
export function isValidPref(key, value) {
  if (!PREF_KEYS.includes(key)) return false;
  if (value === null) return true;
  if (key in ENUMS) return typeof value === 'string' && ENUMS[key].includes(value);
  if (BOOLEANS.includes(key)) return typeof value === 'boolean';
  if (STRINGS.includes(key))
    return typeof value === 'string' && value.length > 0 && value.length < 100;
  if (key === 'first_weekday')
    return (
      Number.isInteger(value) &&
      /** @type {number} */ (value) >= 0 &&
      /** @type {number} */ (value) <= 6
    );
  return typeof value === 'object' && !Array.isArray(value);
}

/** @typedef {Record<string, any>} PrefValues */
/** @typedef {{ values: PrefValues, effective: PrefValues, sources: Record<string, string>, locked: string[], version: number }} PrefsView */
/** @typedef {{ values: PrefValues, defaults: PrefValues, locked: string[], version: number }} PrefsState */

/** @param {Partial<PrefsState>} [init] @returns {PrefsState} */
export const createPrefsState = ({
  values = {},
  defaults = PREF_DEFAULTS,
  locked = [],
  version = 1,
} = {}) => ({
  values: { ...values },
  defaults: { ...defaults },
  locked: [...locked],
  version,
});

/** @param {PrefsState} s @returns {PrefsView} a copy: callers never share objects with the state */
export function viewOf(s) {
  const set = Object.entries(s.values).filter(([, v]) => v != null);
  return structuredClone({
    values: s.values,
    effective: { ...s.defaults, ...Object.fromEntries(set) },
    sources: Object.fromEntries([
      ...Object.keys(s.defaults).map((k) => [k, 'default']),
      ...set.map(([k]) => [k, 'user']),
    ]),
    locked: s.locked,
    version: s.version,
  });
}

/** @param {PrefsState} s @param {Record<string, any>} body @returns {Record<string, string>} field -> code */
function fieldErrors(s, body) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const [k, v] of Object.entries(body)) {
    if (k === 'expected_version') continue;
    if (!PREF_KEYS.includes(k)) out[k] = 'unknown_field';
    else if (!isValidPref(k, v)) out[k] = 'invalid_value';
    else if (s.locked.includes(k)) out[k] = 'setting_locked';
  }
  return out;
}

/**
 * What the server does with one patch. Mutates `s` on success.
 * @param {PrefsState} s @param {Record<string, any>} body
 * @returns {{ ok: true, view: PrefsView } | { ok: false, status: 409 | 422, code: string, fields?: Record<string, string>, current?: PrefsView }}
 */
export function applyPatch(s, body) {
  if (body.expected_version !== undefined && body.expected_version !== s.version)
    return { ok: false, status: 409, code: 'conflict', current: viewOf(s) };
  const fields = fieldErrors(s, body);
  if (Object.keys(fields).length)
    return { ok: false, status: 422, code: 'validation_failed', fields };
  for (const [k, v] of Object.entries(body)) if (k !== 'expected_version') s.values[k] = v;
  s.version += 1;
  return { ok: true, view: viewOf(s) };
}
