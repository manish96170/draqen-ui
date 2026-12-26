// Kept in the lazy prefs service: a catalogue update and optimistic edits both update the running map.
import { resolveSavedOverrides } from '@/platform/keymap/saved-overrides.js';

/** @param {import('./prefs-client.js').PrefsClient} client @param {import('@/platform/keymap/keymap.js').Keymap} keymap */
export function bindShortcutPrefs(client, keymap) {
  let signature = '';
  const apply = () => {
    const prefs = client.getSnapshot().effective;
    const bindings = prefs.shortcut_overrides?.bindings ?? {};
    const actions = keymap.actions();
    const next = JSON.stringify([actions, bindings, prefs.disable_single_key_shortcuts]);
    if (next === signature) return;
    signature = next;
    const result = resolveSavedOverrides(actions, { platform: keymap.platform, bindings });
    keymap.setOverrides(result.overrides);
    keymap.setDisableSingleKey(prefs.disable_single_key_shortcuts === true);
  };
  apply();
  const stopPrefs = client.subscribe(apply);
  const stopMap = keymap.subscribe(apply);
  return () => {
    stopPrefs();
    stopMap();
    keymap.resetBindings();
    keymap.setDisableSingleKey(false);
  };
}
