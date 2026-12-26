// The chord in progress (`g` waiting for `i`): buffer, hint and expiry timers, and the snapshot React reads.
// Pure, no React.
import { chordLabels } from './chord.js';

/** @param {KeyboardEvent} event */
export function consumeKey(event) {
  event.preventDefault();
  event.stopPropagation();
  return true;
}

/** @typedef {{ steps: string[], hint: boolean, completions: { id: string, rest: string[], labels: string[] }[] }} Pending */
/** @typedef {{ version: number, pending: Pending | null }} KeymapSnapshot */
/** @typedef {{ platform: import('./chord.js').Platform, timeoutMs: number, hintMs: number,
 *   timers: { set: (fn: () => void, ms: number) => unknown, clear: (id: unknown) => void },
 *   entries: () => { id: string, seq: string[] }[] }} ChordOptions */

/** @param {ChordOptions} o @param {string[]} steps @param {boolean} hint @returns {Pending} */
function pendingFor({ entries, platform }, steps, hint) {
  const completions = entries()
    .filter((e) => e.seq.length > steps.length && steps.every((s, i) => e.seq[i] === s))
    .map((e) => {
      const rest = e.seq.slice(steps.length);
      return { id: e.id, rest, labels: chordLabels(rest.join(' '), platform) };
    });
  return { steps, hint, completions };
}

/** A tiny external store for useSyncExternalStore. */
function createSnapshotStore() {
  /** @type {KeymapSnapshot} */
  let snapshot = { version: 0, pending: null };
  /** @type {Set<() => void>} */
  const listeners = new Set();
  return {
    get pending() {
      return snapshot.pending;
    },
    /** @param {Pending | null} pending */
    publish(pending) {
      snapshot = { version: snapshot.version + 1, pending };
      for (const l of [...listeners]) l();
    },
    /** @param {() => void} fn */
    subscribe(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    getSnapshot: () => snapshot,
    dispose: () => listeners.clear(),
  };
}

/** @param {ChordOptions} o */
export function createChordState(o) {
  const { timers } = o;
  const store = createSnapshotStore();
  /** @type {string[]} */
  let buffer = [];
  /** @type {unknown[]} */
  let pending = [];

  function clear() {
    for (const id of pending.splice(0)) timers.clear(id);
    if (buffer.length || store.pending) {
      buffer = [];
      store.publish(null);
    }
  }

  return {
    get buffer() {
      return buffer;
    },
    clear,
    /** @param {string[]} steps the keys typed so far, a proper prefix of at least one binding */
    start(steps) {
      for (const id of pending.splice(0)) timers.clear(id);
      buffer = steps;
      store.publish(pendingFor(o, steps, false));
      pending = [
        timers.set(() => store.publish(pendingFor(o, buffer, true)), o.hintMs),
        timers.set(clear, o.timeoutMs),
      ];
    },
    /** Bindings changed: the hint's completions are stale. */
    touch: () => store.publish(store.pending && pendingFor(o, buffer, store.pending.hint)),
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    dispose() {
      clear();
      store.dispose();
    },
  };
}

/** @param {ReturnType<typeof createChordState>} chord */
export function createRecorder(chord) {
  /** @type {((event: KeyboardEvent) => void) | null} */
  let recorder = null;
  return {
    /** @param {KeyboardEvent} event */
    handle(event) {
      if (!recorder) return null;
      if (event.isComposing || event.keyCode === 229) return false;
      recorder(event);
      return consumeKey(event);
    },
    /** @param {(event: KeyboardEvent) => void} fn */
    capture(fn) {
      chord.clear();
      recorder = fn;
      return () => {
        if (recorder === fn) recorder = null;
      };
    },
  };
}
