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

const same = (/** @type {Layout} */ a, /** @type {Layout} */ b) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

/**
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
  let version = 0;
  let inflight = 0;
  let chain = Promise.resolve();
  adapter.subscribe?.(() => {
    const idle = timer === undefined && inflight === 0;
    if (idle && !same(adapter.get() ?? null, current))
      (saved = current = adapter.get() ?? null), emit();
  });
  // Saves run one after another. A failure rolls back only when no newer edit exists; otherwise the newer
  // edit (already queued) supersedes it.
  const flush = () => {
    timer = undefined;
    const sending = current;
    const sent = version;
    inflight += 1;
    chain = chain.then(async () => {
      try {
        await adapter.set(sending);
        saved = sending;
      } catch (e) {
        if (sent === version) {
          current = saved;
          emit();
        }
        onError?.(e);
      } finally {
        inflight -= 1;
      }
    });
    return chain;
  };
  return {
    get: () => current,
    subscribe(/** @type {() => void} */ fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    /** @param {Layout} next null resets to the workspace default */
    set(next) {
      if (next === current) return;
      current = next;
      version += 1;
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
