// Plans edits using the latest optimistic preferences, never an old render's copy.
import { findConflicts } from '@/platform/keymap/conflicts.js';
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
  if (chord !== null && !validSavedSequence(chord, keymap.platform))
    return { error: true, conflicts: [] };
  const { overrides } = resolveSavedOverrides(keymap.actions(), {
    platform: keymap.platform,
    bindings,
  });
  const next = { ...overrides, [id]: chord === null ? null : [chord] };
  return {
    error: false,
    conflicts: findConflicts(keymap.actions(), {
      platform: keymap.platform,
      overrides: next,
      only: id,
    }),
  };
}
