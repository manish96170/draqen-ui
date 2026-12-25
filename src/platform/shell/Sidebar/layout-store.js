// The user's sidebar layout (`shell_layout`) with optimistic apply and a debounced write through an injected
// adapter. The app injects the prefs client's adapter (`prefs-ui/prefs-layout-adapter.js`); the memory adapter below
// is the default for tests and for a page without a session. A failed write rolls the layout back to the last saved
// value. An adapter with `subscribe` can push a value that arrived from elsewhere (first load, another tab); it is
// taken only while no edit of this store is waiting or in flight, so it never overwrites a newer local edit.
import { useSyncExternalStore } from 'react';

/** @typedef {import('./resolve.js').Layout} Layout */
/** @typedef {{ get(): Layout, set(layout: Layout): void | Promise<void>, subscribe?(fn: () => void): () => void }} LayoutAdapter */
export const SAVE_DELAY_MS = 600;

/** @param {Layout} [initial] @returns {LayoutAdapter} */
export function createMemoryLayoutAdapter(initial = null) {
  /** @type {Layout} */
  let value = initial;
  return {
    get: () => value,
    set(next) {
      value = next;
    },
  };
}

/** @param {LayoutAdapter} adapter @param {Layout} layout @returns {Promise<null | { error: unknown }>} */
const trySave = (adapter, layout) =>
  Promise.resolve()
    .then(() => adapter.set(layout))
    .then(
      () => null,
      (error) => ({ error }),
    );

const same = (/** @type {Layout} */ a, /** @type {Layout} */ b) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * A value pushed by the adapter is taken when the store has no edit waiting or in flight; otherwise it is kept and
 * taken after the save settles (call the returned function then), unless a newer local edit exists by then.
 * @param {LayoutAdapter} adapter @param {{ busy(): boolean, current(): Layout, take(l: Layout): void }} h
 */
function pushReconciler(adapter, h) {
  let pushed = false;
  const reconcile = () => {
    if (!pushed || h.busy()) return;
    pushed = false;
    const next = adapter.get() ?? null;
    if (!same(next, h.current())) h.take(next);
  };
  adapter.subscribe?.(() => ((pushed = true), reconcile()));
  return reconcile;
}

/**
 * Saves run one after another. A failure rolls back only when no newer edit exists (the newer one supersedes it)
 * and sets `getError()`.
 * @param {LayoutAdapter} adapter
 * @param {{ delay?: number, onError?: (e: unknown) => void }} [options]
 */
export function createLayoutStore(adapter, { delay = SAVE_DELAY_MS, onError } = {}) {
  /** @type {Layout} */
  let saved = adapter.get() ?? null;
  /** @type {Layout} */
  let current = saved;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const listeners = new Set(/** @type {(() => void)[]} */ ([]));
  const emit = () => listeners.forEach((l) => l());
  let [version, inflight, failed, chain] = [0, 0, false, Promise.resolve()];
  const reconcile = pushReconciler(adapter, {
    busy: () => timer !== undefined || inflight > 0,
    current: () => current,
    take: (next) => ((saved = current = next), emit()),
  });
  const flush = () => {
    timer = undefined;
    const [sending, sent] = [current, version];
    inflight += 1;
    chain = chain.then(async () => {
      const err = await trySave(adapter, sending);
      if (err === null) saved = sending;
      else {
        if (sent === version) ([current, failed] = [saved, true]), emit();
        onError?.(err.error);
      }
      inflight -= 1;
      reconcile();
    });
    return chain;
  };
  return {
    get: () => current,
    /** True after a save failed and the layout was rolled back; the next edit clears it. */
    getError: () => failed,
    subscribe(/** @type {() => void} */ fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    /** @param {Layout} next null resets to the workspace default */
    set(next) {
      if (next === current) return;
      current = next;
      version += 1;
      failed = false;
      emit();
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush: () => (timer === undefined ? Promise.resolve() : (clearTimeout(timer), flush())),
  };
}

/** @typedef {ReturnType<typeof createLayoutStore>} LayoutStore */

/** @type {LayoutStore} */
let shared;
/** The default store of the page (memory adapter). @returns {LayoutStore} */
export const defaultLayoutStore = () => (shared ??= createLayoutStore(createMemoryLayoutAdapter()));

/** @param {LayoutStore} store @returns {Layout} */
export const useLayout = (store) => useSyncExternalStore(store.subscribe, store.get, store.get);

/** True after a save failed and the layout was rolled back. @param {LayoutStore} store */
export const useLayoutError = (store) =>
  useSyncExternalStore(store.subscribe, store.getError, store.getError);
