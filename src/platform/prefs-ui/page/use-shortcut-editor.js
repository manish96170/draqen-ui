import { useRef, useState } from 'react';
import {
  cleanBindings,
  conflictsFor,
  proposeBinding,
  saveBindings,
  savedBindings,
} from './shortcut-edit.js';
import { useShortcutRecording } from './use-shortcut-recording.js';

/** @typedef {{ id: string, chord: string, other: string }} PendingConflict */
/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {import('../prefs-client.js').PrefsClient} client */
export function useShortcutEditor(keymap, client) {
  const [conflict, setConflict] = useState(/** @type {PendingConflict | null} */ (null));
  const [invalid, setInvalid] = useState(false);
  const focus = useRef(/** @type {HTMLElement | null} */ (null));
  const close = () => {
    setConflict(null);
    focus.current?.focus();
  };
  const record = (/** @type {string} */ id, /** @type {string} */ chord) => {
    const bindings = savedBindings(client);
    const result = proposeBinding(keymap, bindings, id, chord);
    setInvalid(result.error);
    if (result.error) return;
    if (result.conflicts.length) {
      const c = result.conflicts[0];
      setConflict({ id, chord, other: c.a === id ? c.b : c.a });
    } else void saveBindings(client, { ...bindings, [id]: chord });
  };
  const capture = useShortcutRecording(keymap, record);
  const start = (/** @type {string} */ id, /** @type {HTMLElement} */ button) => {
    focus.current = button;
    setConflict(null);
    setInvalid(false);
    capture.start(id, button);
  };
  const swap = () => {
    if (!conflict) return;
    const { id, chord, other } = conflict;
    const bindings = savedBindings(client);
    const old = keymap.keysOf(id);
    const candidate = { ...cleanBindings(keymap, bindings), [id]: chord, [other]: old[0] ?? null };
    if (old.length > 1 || conflictsFor(keymap, candidate).length) return setInvalid(true);
    void saveBindings(client, { ...bindings, [id]: chord, [other]: old[0] ?? null });
    close();
  };
  const reset = (/** @type {string} */ id) => {
    const bindings = { ...savedBindings(client) };
    delete bindings[id];
    const candidate = cleanBindings(keymap, savedBindings(client));
    delete candidate[id];
    if (conflictsFor(keymap, candidate).length) return setInvalid(true);
    void saveBindings(client, bindings);
  };
  return { ...capture, start, conflict, invalid, close, swap, reset };
}
