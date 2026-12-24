// Shortcut strings (`Mod+K`, `g i`) to display labels and to aria-keyshortcuts, through the keymap's chord code.
import { ariaKeyShortcuts, chordLabels, detectPlatform } from '@/platform/keymap/chord.js';

/** @param {string} keys @returns {string[]} one label per step; the raw text when the chord is invalid */
export function shortcutLabels(keys) {
  try {
    return chordLabels(keys, detectPlatform());
  } catch {
    return String(keys).split(/\s+/).filter(Boolean);
  }
}

/** @param {string | undefined} keys @returns {string | undefined} aria-keyshortcuts value, undefined when not expressible */
export function shortcutAria(keys) {
  if (!keys) return undefined;
  try {
    return ariaKeyShortcuts(keys, detectPlatform());
  } catch {
    return undefined;
  }
}
