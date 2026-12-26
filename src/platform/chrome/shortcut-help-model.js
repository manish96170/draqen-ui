// What the shortcut help dialog lists (F26-U07): every bound action of the keymap, grouped by scope, with the
// labels of the running platform. Pure, no React: the dialog only renders it.
import { chordLabels, parseChord, startsWithBareKey } from '@/platform/keymap/chord.js';

/** Scope ids the platform labels itself; any other scope shows its id. */
export const SCOPE_LABEL_KEYS = Object.freeze(
  /** @type {Record<string, string>} */ ({
    global: 'shell.shortcut.scope.global',
    dialog: 'shell.shortcut.scope.dialog',
    editor: 'shell.shortcut.scope.editor',
  }),
);

/** @typedef {{ labelKey?: string, atom?: string }} ActionInfo what a feature manifest says about an action id
 * @typedef {{ id: string, label: string, chords: string[] }} HelpRow `chords` are display labels, one per binding
 * @typedef {{ scope: string, title: string, rows: HelpRow[] }} HelpGroup */

const compare = (/** @type {string} */ a, /** @type {string} */ b) => a.localeCompare(b);

/** @param {string} scope @param {(key: string) => string} translate */
const scopeTitle = (scope, translate) =>
  SCOPE_LABEL_KEYS[scope] ? translate(SCOPE_LABEL_KEYS[scope]) : scope;

/** @param {import('@/platform/keymap/conflicts.js').KeyAction} action @param {Parameters<typeof buildShortcutHelp>[0] & { can: (atom: string) => boolean }} o @returns {HelpRow | null} */
function rowOf(action, { keymap, translate, describe, can }) {
  const info = describe?.(action.id);
  if (info?.atom && !can(info.atom)) return null;
  const chords = keymap
    .keysOf(action.id)
    .filter((c) => !keymap.singleKeyOff?.() || !startsWithBareKey(parseChord(c, keymap.platform)))
    .map((c) => chordLabels(c, keymap.platform).join(' '));
  const key = action.labelKey ?? info?.labelKey;
  return chords.length ? { id: action.id, label: key ? translate(key) : action.id, chords } : null;
}

/**
 * @param {{ keymap: Pick<import('@/platform/keymap/keymap.js').Keymap, 'actions' | 'keysOf' | 'platform'> & Partial<Pick<import('@/platform/keymap/keymap.js').Keymap, 'singleKeyOff'>>,
 *   translate: (key: string) => string, describe?: (id: string) => ActionInfo | undefined,
 *   can?: (atom: string) => boolean }} o
 * `describe` supplies the label key of feature shortcuts (they carry none themselves) and the permission atom;
 * an action the user may not run is left out, an unbound one too.
 * @returns {HelpGroup[]} the global scope first, then the others by title; rows by label
 */
export function buildShortcutHelp({ keymap, translate, describe, can = () => true }) {
  /** @type {Map<string, HelpRow[]>} */
  const byScope = new Map();
  for (const action of keymap.actions()) {
    const row = rowOf(action, { keymap, translate, describe, can });
    if (!row) continue;
    const scope = action.scope ?? 'global';
    byScope.set(scope, [...(byScope.get(scope) ?? []), row]);
  }
  return [...byScope]
    .map(([scope, rows]) => ({
      scope,
      title: scopeTitle(scope, translate),
      rows: rows.sort((a, b) => compare(a.label, b.label)),
    }))
    .sort((a, b) =>
      a.scope === 'global' ? -1 : b.scope === 'global' ? 1 : compare(a.title, b.title),
    );
}
