// React access to the app's prefs client (one per <draqen-app>, created at boot).
import { createContext, useContext, useSyncExternalStore } from 'react';

/** @type {import('react').Context<import('./prefs-client.js').PrefsClient | null>} */
export const PrefsContext = createContext(/** @type {any} */ (null));

/** @returns {import('./prefs-client.js').PrefsClient} */
export function usePrefsClient() {
  const client = useContext(PrefsContext);
  if (!client) throw new Error('usePrefsClient must be used inside <PrefsContext.Provider>');
  return client;
}

/** The saved prefs with pending edits laid over them; re-renders on every change. */
export function usePrefs() {
  const client = usePrefsClient();
  return useSyncExternalStore(client.subscribe, client.getSnapshot, client.getSnapshot);
}

/** The client, or null while the app is still starting it (the page shows a skeleton meanwhile). */
export const useOptionalPrefsClient = () => useContext(PrefsContext);
