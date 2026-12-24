// The user's sidebar layout (`shell_layout`) with optimistic apply and a debounced write through an injected
// prefs adapter (the real `PATCH /v1/me/prefs` client arrives with the prefs units; until then the default
// adapter keeps the value in memory). A failed write rolls the layout back to the last saved value.
import { useSyncExternalStore } from 'react';

/** @typedef {import('./resolve.js').Layout} Layout */
/** @typedef {{ get(): Layout, set(layout: Layout): void | Promise<void> }} LayoutAdapter */
export const SAVE_DELAY_MS = 600;

// TODO(F26-U22/U27): memory-only on purpose. No prefs store or `PATCH /v1/me/prefs` client exists yet, so edits
// last until reload. Replace with an adapter that writes `shell_layout` when the prefs units land.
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
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const emit = () => {
    for (const l of listeners) l();
  };
  let version = 0;
  /** @type {Promise<void>} */
  let chain = Promise.resolve();
  // Saves run one after another. A failure rolls back only when no newer edit exists; otherwise the newer
  // edit (already queued) supersedes it.
  const flush = () => {
    timer = undefined;
    const sending = current;
    const sent = version;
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
