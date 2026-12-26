// Keymap engine (F26 9.5): actions with scoped, chorded bindings; handlers; a scope stack; rebinding with
// conflict detection. Pure, no React: `handle(event)` is wired to a DOM element by react.jsx.
import {
  addHandler,
  candidates,
  continues,
  createTable,
  enterScope,
  exact,
  entries,
  keysOf,
  labelsOf,
} from './bindings.js';
import { detectPlatform, parseChord, startsWithBareKey, stepFromEvent } from './chord.js';
import { createChordState, createRecorder } from './chord-state.js';
import { findConflicts, planRebind, sequencesOf } from './conflicts.js';
import { isEditableTarget } from './editable.js';

/** @typedef {import('./chord.js').Platform} Platform */
/** @typedef {import('./conflicts.js').KeyAction} KeyAction */
export { isEditableTarget } from './editable.js';

/** @param {KeyboardEvent} event */
function consume(event) {
  event.preventDefault();
  event.stopPropagation();
  return true;
}

/** @typedef {{ t: import('./bindings.js').Table, chord: ReturnType<typeof createChordState>, platform: Platform }} Core */

/** @param {Core} k @param {KeyboardEvent} event @param {string[]} steps @param {ReturnType<typeof candidates>} list */
function dispatch({ t, chord }, event, steps, list) {
  for (const e of exact(list, steps)) {
    const fn = t.handlers.get(e.id)?.at(-1)?.fn;
    if (fn && fn(event) !== false) {
      chord.clear();
      return consume(event);
    }
  }
  if (!continues(list, steps)) return false;
  chord.start(steps);
  return consume(event);
}

/** @param {Core} k @param {KeyboardEvent} event @returns {boolean} whether a binding consumed the event */
function handle(k, event) {
  const { t, chord, platform } = k;
  if (event.isComposing || event.keyCode === 229) return false;
  const step = stepFromEvent(event, platform);
  if (!step) return false;
  if (step === 'escape' && chord.buffer.length) {
    chord.clear();
    return false;
  }
  const list = candidates(t, isEditableTarget(event.composedPath?.()[0] ?? event.target));
  if (chord.buffer.length && dispatch(k, event, [...chord.buffer, step], list)) return true;
  // A key that does not continue the chord ends it and is then handled as a fresh key.
  chord.clear();
  return dispatch(k, event, [step], list);
}

/** Read-only lookups. @param {Core} k */
function queries({ t, platform }) {
  const all = () => [...t.actions.values()];
  const conflictsOn = (/** @type {Platform} */ p) =>
    findConflicts(all(), { platform: p, overrides: t.overrides });
  return {
    keysOf: (/** @type {string} */ id) => keysOf(t, id),
    activeKeysOf: (/** @type {string} */ id) =>
      keysOf(t, id).filter(
        (key) => !t.disableSingleKey || !startsWithBareKey(parseChord(key, platform)),
      ),
    labelsOf: (/** @type {string} */ id) => labelsOf(t, id),
    /** @returns {import('./conflicts.js').Conflict[]} clashes among the defined actions on this platform */
    conflicts: () => conflictsOn(platform),
    /** @returns {import('./conflicts.js').Conflict[]} clashes on every platform (for build-time checks) */
    allConflicts: () => /** @type {Platform[]} */ (['mac', 'win', 'linux']).flatMap(conflictsOn),
    /** @returns {readonly KeyAction[]} */
    actions: all,
  };
}

/**
 * @param {{ t: import('./bindings.js').Table, platform: Platform, changed: () => void }} k
 * @param {string} id @param {string[] | null} keys `null` unbinds @param {boolean} swap unbind the clashing actions instead of refusing
 * @returns {{ ok: true } | { ok: false, conflicts: import('./conflicts.js').Conflict[] }}
 */
function rebind({ t, platform, changed }, id, keys, swap) {
  if (!t.actions.has(id)) throw new Error(`unknown keymap action "${id}"`);
  const all = [...t.actions.values()];
  const plan = planRebind(all, { platform, overrides: t.overrides, id, keys, swap });
  if (!plan.ok) return plan;
  t.overrides = plan.overrides;
  changed();
  return { ok: true };
}

/** Changes to actions, handlers, scopes and user bindings. @param {Core} k */
function mutators({ t, chord, platform }) {
  const changed = () => {
    t.index = null;
    chord.touch();
  };
  return {
    /** Adds actions. @param {readonly KeyAction[]} list @returns {() => void} remove them again */
    define(list) {
      for (const a of list) {
        if (t.actions.has(a.id)) throw new Error(`duplicate keymap action "${a.id}"`);
        sequencesOf(a, platform);
      }
      for (const a of list) t.actions.set(a.id, a);
      changed();
      return () => {
        for (const a of list) t.actions.delete(a.id);
        changed();
      };
    },
    /** Latest bound handler wins; returning `false` passes the key on to lower scopes. */
    bind: (/** @type {string} */ id, /** @type {(e: KeyboardEvent) => unknown} */ fn) =>
      addHandler(t, id, fn),
    /** Marks a scope active (a focused list, an open dialog). @param {string} scope */
    enterScope: (scope) => enterScope(t, scope),
    /** @param {boolean} on hide single-key bindings (`disable_single_key_shortcuts`) */
    setDisableSingleKey(on) {
      t.disableSingleKey = on;
      changed();
    },
    /** @param {Record<string, string[] | null>} next user overrides over the shipped defaults */
    setOverrides(next) {
      t.overrides = { ...next };
      changed();
    },
    resetBindings() {
      t.overrides = {};
      changed();
    },
    rebind: (
      /** @type {string} */ id,
      /** @type {string[] | null} */ keys,
      /** @type {{ swap?: boolean }} */ opts = {},
    ) => rebind({ t, platform, changed }, id, keys, opts.swap === true),
  };
}

/**
 * @param {{ platform?: Platform, chordTimeoutMs?: number, hintDelayMs?: number,
 *   disableSingleKey?: boolean, timers?: { set: typeof setTimeout, clear: typeof clearTimeout } }} [options]
 */
export function createKeymap(options = {}) {
  const platform = options.platform ?? detectPlatform();
  const t = createTable(platform, options.disableSingleKey === true);
  const timers = /** @type {any} */ (options.timers) ?? {
    set: (/** @type {() => void} */ fn, /** @type {number} */ ms) => setTimeout(fn, ms),
    clear: (/** @type {unknown} */ id) => clearTimeout(/** @type {any} */ (id)),
  };
  const chord = createChordState({
    platform,
    timeoutMs: options.chordTimeoutMs ?? 1000,
    hintMs: options.hintDelayMs ?? 300,
    timers,
    entries: () => entries(t),
  });
  const k = { t, chord, platform };
  const recorder = createRecorder(chord);
  return {
    platform,
    handle: (/** @type {KeyboardEvent} */ event) => recorder.handle(event) ?? handle(k, event),
    capture: recorder.capture,
    ...queries(k),
    ...mutators(k),
    subscribe: chord.subscribe,
    getSnapshot: chord.getSnapshot,
    cancelChord: chord.clear,
    dispose() {
      chord.dispose();
      t.handlers.clear();
      t.scopes.length = 0;
    },
  };
}

/** @typedef {ReturnType<typeof createKeymap>} Keymap */
/** @typedef {import('./chord-state.js').KeymapSnapshot} KeymapSnapshot */
