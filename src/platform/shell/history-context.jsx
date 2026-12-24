import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useRouter } from '@/platform/router/react.jsx';
import { createHistoryStore } from './history-store.js';

/** @typedef {ReturnType<typeof createHistoryStore>} HistoryStoreApi */
const Ctx = createContext(/** @type {HistoryStoreApi | null} */ (null));

/**
 * Owns the navigation history of one app element: it records from the first render of the shell, whichever layout
 * is shown. `kv` is the persistence of the recents (memory-only until the engine exposes its `kv` store).
 * @param {{ kv?: import('./history-store.js').Kv, children?: import('react').ReactNode }} props
 */
export function HistoryProvider({ kv, children }) {
  const router = useRouter();
  const store = useMemo(() => createHistoryStore({ router, kv }), [router, kv]);
  useEffect(() => store.start(), [store]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** @returns {HistoryStoreApi | null} null outside a provider (the history controls then stay out of the top bar) */
export const useHistoryStore = () => useContext(Ctx);

/** @param {HistoryStoreApi} store */
export const useHistorySnapshot = (store) =>
  useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
