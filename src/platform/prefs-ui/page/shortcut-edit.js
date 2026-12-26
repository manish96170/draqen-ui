// Plans edits using the latest optimistic preferences, never an old render's copy.
import { findConflicts } from '@/platform/keymap/conflicts.js';
import { reservedBy } from '@/platform/keymap/reserved.js';
import { resolveSavedOverrides, validSavedSequence } from '@/platform/keymap/saved-overrides.js';

/** @param {import('../prefs-client.js').PrefsClient} client */
export const savedBindings = (client) =>
  client.getSnapshot().effective.shortcut_overrides?.bindings ?? {};

/** @param {import('../prefs-client.js').PrefsClient} client @param {Record<string, string | null>} bindings */
export const saveBindings = (client, bindings) =>
  client.set({ shortcut_overrides: { v: 1, bindings } });

/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {Record<string, string | null>} bindings */
export function cleanBindings(keymap, bindings) {
  const { overrides } = resolveSavedOverrides(keymap.actions(), {
    platform: keymap.platform,
    bindings,
  });
  return Object.fromEntries(Object.entries(overrides).map(([id, keys]) => [id, keys?.[0] ?? null]));
}

/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {Record<string, string | null>} bindings */
export function conflictsFor(keymap, bindings) {
  const overrides = Object.fromEntries(
    Object.entries(bindings).map(([id, chord]) => [id, chord === null ? null : [chord]]),
  );
  return findConflicts(keymap.actions(), { platform: keymap.platform, overrides });
}

/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {Record<string, string | null>} bindings @param {string} id @param {string | null} chord */
export function proposeBinding(keymap, bindings, id, chord) {
  const action = keymap.actions().find((a) => a.id === id);
  if (!action || (chord !== null && !validSavedSequence(chord, keymap.platform)))
    return { error: true, reserved: null, conflicts: [] };
  const reserved = chord === null ? null : reservedBy(chord, keymap.platform, action);
  if (reserved) return { error: true, reserved, conflicts: [] };
  const { overrides } = resolveSavedOverrides(keymap.actions(), {
    platform: keymap.platform,
    bindings,
  });
  const next = { ...overrides, [id]: chord === null ? null : [chord] };
  return {
    error: false,
    reserved: null,
    conflicts: findConflicts(keymap.actions(), {
      platform: keymap.platform,
      overrides: next,
      only: id,
    }),
  };
}

/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {Record<string, string | null>} bindings @param {{ id: string, chord: string, other: string }} conflict */
export function planSwap(keymap, bindings, { id, chord, other }) {
  const original = proposeBinding(keymap, bindings, id, chord);
  if (original.reserved) return { reason: 'reserved', owner: original.reserved };
  if (original.error) return { reason: 'invalid' };
  const old = keymap.keysOf(id);
  if (old.length > 1 || keymap.keysOf(other).length > 1) return { reason: 'multiple' };
  const check = proposeBinding(keymap, bindings, other, old[0] ?? null);
  if (check.reserved) return { reason: 'reserved', owner: check.reserved };
  if (check.error) return { reason: 'invalid' };
  const candidate = { ...cleanBindings(keymap, bindings), [id]: chord, [other]: old[0] ?? null };
  if (conflictsFor(keymap, candidate).length) return { reason: 'invalid' };
  return { reason: 'ok', bindings: { ...bindings, [id]: chord, [other]: old[0] ?? null } };
}

/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {Record<string, string | null>} bindings @param {string} id */
export function planReset(keymap, bindings, id) {
  const next = { ...bindings };
  const candidate = cleanBindings(keymap, bindings);
  delete next[id];
  delete candidate[id];
  return conflictsFor(keymap, candidate).length ? null : next;
}
