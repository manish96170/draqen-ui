import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from '@/platform/router/react.jsx';
import { recordHistory } from './history-recorder.js';

/** @typedef {ReturnType<typeof import('./history-store.js').createHistoryStore>} HistoryStoreApi */
const Ctx = createContext(/** @type {HistoryStoreApi | null | undefined} */ (undefined));

/**
 * Record immediately, while the history implementation loads; the controls already load lazily.
 * @param {{ kv?: import('./history-store.js').Kv, children?: import('react').ReactNode }} props
 */
export function HistoryProvider({ kv, children }) {
  const router = useRouter();
  const [entry, setEntry] = useState(
    /** @type {{ router: typeof router, kv: typeof kv, store: HistoryStoreApi | null } | null} */ (
      null
    ),
  );
  useEffect(
    () => recordHistory(router, kv, (store) => setEntry({ router, kv, store })),
    [router, kv],
  );
  return (
    <Ctx.Provider value={entry?.router === router && entry.kv === kv ? entry.store : undefined}>
      {children}
    </Ctx.Provider>
  );
}

export const useHistoryStatus = () => useContext(Ctx);
/** @returns {HistoryStoreApi | null} null outside a provider */
export const useHistoryStore = () => useHistoryStatus() ?? null;

/** @param {HistoryStoreApi} store */
export const useHistorySnapshot = (store) =>
  useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
