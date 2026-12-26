import { useRef, useState } from 'react';
import {
  planReset,
  planSwap,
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
  const [multiple, setMultiple] = useState(false);
  const [reserved, setReserved] = useState(/** @type {string | null} */ (null));
  const focus = useRef(/** @type {HTMLElement | null} */ (null));
  const clearFeedback = () => {
    setConflict(null);
    setMultiple(false);
    setReserved(null);
    setInvalid(false);
  };
  const close = () => {
    clearFeedback();
    focus.current?.focus();
  };
  const record = (/** @type {string} */ id, /** @type {string} */ chord) => {
    const bindings = savedBindings(client);
    const result = proposeBinding(keymap, bindings, id, chord);
    setReserved(result.reserved);
    setInvalid(result.error && !result.reserved);
    if (result.error) return;
    if (result.conflicts.length) {
      const c = result.conflicts[0];
      setConflict({ id, chord, other: c.a === id ? c.b : c.a });
    } else void saveBindings(client, { ...bindings, [id]: chord });
  };
  const capture = useShortcutRecording(keymap, record);
  const start = (/** @type {string} */ id, /** @type {HTMLElement} */ button) => {
    focus.current = button;
    clearFeedback();
    capture.start(id, button);
  };
  const swap = () => {
    if (!conflict) return;
    const result = planSwap(keymap, savedBindings(client), conflict);
    if (result.reason === 'multiple') return setMultiple(true);
    if (result.reason === 'reserved') return setReserved(result.owner ?? null);
    if (!result.bindings) return setInvalid(true);
    void saveBindings(client, result.bindings);
    close();
  };
  const reset = (/** @type {string} */ id) => {
    const bindings = planReset(keymap, savedBindings(client), id);
    if (!bindings) return setInvalid(true);
    void saveBindings(client, bindings);
  };
  return { ...capture, start, conflict, invalid, multiple, reserved, close, swap, reset };
}
