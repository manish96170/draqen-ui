// One preference as a form control sees it: the effective value (pending edits included), who set it, whether an
// admin locked it, and a setter that applies at once. `own` is what the user chose (null or undefined: inherited).
import { usePrefs, usePrefsClient } from '../prefs-context.js';

/** @param {string} key */
export function usePref(key) {
  const client = usePrefsClient();
  const snap = usePrefs();
  return {
    value: snap.effective[key],
    own: snap.values[key],
    source: snap.sources[key],
    locked: snap.locked.includes(key),
    set: (/** @type {unknown} */ next) => client.set({ [key]: next }),
  };
}
