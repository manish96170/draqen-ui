# Keymap (F26-U07)

Scoped, chorded keyboard shortcuts. Actions come from the feature manifests (`shortcuts: [{ id, chord, scope }]`) and from `core-shortcuts.js` (`Mod+K` opens the command menu). A feature binds a handler with `useShortcut(id, fn)`; a shortcut whose id equals a command id runs that command (see `../command`).

| File             | What                                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chord.js`       | Chord grammar, `stepFromEvent` (`composedPath`-safe key normalisation, `event.code` for non-Latin layouts and the Space leader), platform-aware labels.         |
| `conflicts.js`   | `findConflicts` (same sequence or prefix in overlapping scopes, `global` overlaps all), `planRebind`, per-platform key arrays (`{ mac, win, linux, default }`). |
| `bindings.js`    | The binding table: scope order (dialog, editor, newest scope, global), candidates for a key, handler stack.                                                     |
| `chord-state.js` | Chord in progress: 1000 ms expiry, hint after 300 ms, snapshot for React.                                                                                       |
| `keymap.js`      | `createKeymap`: `define`, `bind`, `enterScope`, `handle(event)`, `rebind` (refuses or swaps on conflict), overrides, `disableSingleKey`.                        |
| `react.jsx`      | `KeymapProvider` (one capture-phase `keydown` listener on the app root), `useShortcut`, `useKeyScope`, `useKeymap`.                                             |
| `ChordHint.jsx`  | Live region listing what can follow the keys typed so far.                                                                                                      |

## Rules

- `Mod` is Cmd on macOS and Ctrl elsewhere; `Ctrl` is the same key as `Mod` outside macOS. Labels are `⌘K` on macOS and `Ctrl+K` elsewhere.
- Keys outside the app root are never captured. Typing in a field skips bindings without `allowInEditor`. IME composition is skipped.
- `dialog` blocks lower scopes except actions marked `overDialog` (the command menu). The newest mounted handler of an action wins; returning `false` passes the key on to lower scopes.
- A key that does not continue a chord ends it and is handled as a fresh key. `Esc` clears the chord and is not consumed.
- Boot reports clashes between shortcuts as non-fatal `draqen:error` events (`keymap_conflict`) on every platform; it never throws.

The shortcut help dialog (`?` and the command "Show keyboard shortcuts") lives in `../chrome/ShortcutHelp.jsx`: it lists the actions of the keymap grouped by scope, with the labels of the running platform and the user's rebinding, and leaves out actions whose command needs a permission the user lacks. Labels of feature shortcuts come from the command with the same id.

Not in this unit yet: `scripts/build-shortcuts.mjs` with `shortcuts.json`, the generated tables of `08-keyboard-shortcuts.md`, and the Preferences UI for rebinding. The engine already offers `rebind`, `setOverrides` and `findConflicts` for them.
