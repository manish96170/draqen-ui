// Conversion between the preferences wire format and the keymap's array-valued overrides.
// This module is deliberately independent of the boot bundle and does not mutate preferences.
import { parseChord } from './chord.js';
import { findConflicts } from './conflicts.js';
import { reservedBy } from './reserved.js';

/** @typedef {import('./conflicts.js').KeyAction} KeyAction */
/** @typedef {import('./chord.js').Platform} Platform */
/** @typedef {Record<string, string | null>} SavedBindings */
/** @typedef {Record<string, string[] | null>} EngineBindings */

export const MAX_BINDINGS = 200;
export const MAX_IMPORT_BYTES = 64 * 1024;
const NAMED_KEY =
  /^(?:enter|escape|space|tab|backspace|delete|insert|home|end|pageup|pagedown|arrowup|arrowdown|arrowleft|arrowright|f(?:[1-9]|1\d|2[0-4]))$/;

/** A bounded sequence of actual keys, not arbitrary strings accepted by the permissive chord parser.
 * @param {unknown} value @param {Platform} platform */
export function validSavedSequence(value, platform) {
  if (typeof value !== 'string' || value.length > 128 || value.trim() !== value) return false;
  try {
    const steps = parseChord(value, platform);
    return steps.every((step) => {
      const key = step.endsWith('+') ? '+' : step.split('+').at(-1);
      return !!key && (key.length === 1 || NAMED_KEY.test(key));
    });
  } catch {
    return false;
  }
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Validate a complete import before applying anything. Unknown action ids and malformed chords fail closed.
 * @param {string} json @param {readonly KeyAction[]} actions @param {Platform} platform
 * @returns {{ ok: true, value: {v: 1, bindings: SavedBindings} } | { ok: false, reserved?: string }} */
export function parseShortcutImport(json, actions, platform) {
  if (json.length > MAX_IMPORT_BYTES || new TextEncoder().encode(json).length > MAX_IMPORT_BYTES)
    return { ok: false };
  try {
    const value = JSON.parse(json);
    if (!object(value) || value.v !== 1 || !object(value.bindings)) return { ok: false };
    if (Object.keys(value).some((key) => key !== 'v' && key !== 'bindings')) return { ok: false };
    const entries = Object.entries(value.bindings);
    const ids = new Map(actions.map((action) => [action.id, action]));
    if (entries.length > MAX_BINDINGS) return { ok: false };
    for (const [id, chord] of entries) {
      const action = ids.get(id);
      if (!action || (chord !== null && !validSavedSequence(chord, platform))) return { ok: false };
      if (chord !== null) {
        const reserved = reservedBy(/** @type {string} */ (chord), platform, action);
        if (reserved) return { ok: false, reserved };
      }
    }
    const bindings = /** @type {SavedBindings} */ (Object.fromEntries(entries));
    const overrides = Object.fromEntries(
      Object.entries(bindings).map(([id, chord]) => [id, chord === null ? null : [chord]]),
    );
    if (findConflicts(actions, { platform, overrides }).length) return { ok: false };
    return { ok: true, value: { v: 1, bindings } };
  } catch {
    return { ok: false };
  }
}

/** Remove conflicting saved overrides until reverting to defaults cannot introduce another conflict.
 * Defaults that already conflict are not changed. Each ignored id can be reported in the preferences banner.
 * @param {readonly KeyAction[]} actions @param {{ platform: Platform, bindings: SavedBindings }} options
 * @returns {{ overrides: EngineBindings, ignored: string[] }} */
export function resolveSavedOverrides(actions, { platform, bindings }) {
  const known = new Map(actions.map((action) => [action.id, action]));
  /** @type {EngineBindings} */
  const overrides = {};
  const ignored = new Set(/** @type {string[]} */ ([]));
  for (const [id, chord] of Object.entries(bindings)) {
    const action = known.get(id);
    if (
      !action ||
      (chord !== null &&
        (!validSavedSequence(chord, platform) || reservedBy(chord, platform, action)))
    )
      ignored.add(id);
    else
      Object.defineProperty(overrides, id, {
        value: chord === null ? null : [chord],
        enumerable: true,
        configurable: true,
      });
  }
  for (;;) {
    const conflicts = findConflicts(actions, { platform, overrides });
    const remove = new Set(
      conflicts.flatMap(({ a, b }) => [a, b]).filter((id) => Object.hasOwn(overrides, id)),
    );
    if (!remove.size) break;
    for (const id of remove) {
      delete overrides[id];
      ignored.add(id);
    }
  }
  return { overrides, ignored: [...ignored] };
}
