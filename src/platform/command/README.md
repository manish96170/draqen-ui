# Command menu (F26-U08)

`Mod+K` opens a React Aria dialog with a combobox (`SearchField` + `Autocomplete`) over a listbox. The menu is a lazy chunk, fetched when the page is idle, and stays mounted (closed) after its first open, so reopening takes about 30 ms.

| File                  | What                                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fuzzy.js`            | Subsequence match with word-start, camelCase, run and prefix bonuses; accent and case insensitive.                                                                      |
| `registry.js`         | `createCommandRegistry`: `register(source)`, `sources()` (first-load bundle).                                                                                           |
| `query.js`            | `queryCommands(registry, input, ctx)`: permission filtering (`atom`, `entitlement`, `when`), prefix modes (`i foo`), fuzzy ranking, async sources. Lazy, with the menu. |
| `sources.js`          | Built-in sources: feature `commands` and navigation (nav items whose route has no parameters). `bindCommandShortcuts` ties shortcuts to commands by id.                 |
| `CommandMenuHost.jsx` | In the first-load bundle: owns the open state and the `Mod+K` binding, loads the menu on demand.                                                                        |
| `CommandMenu.jsx`     | The dialog (lazy). Loads the namespaces of the registered features so labels are translated. Installs its own stylesheet (`command.css`) when it first renders.         |

## Commands

Features declare `commands: [{ id, labelKey, run, atom? }]` in `defineFeature`; nothing registers them by hand. An entity source (issues, projects) registers with `registry.register({ id, prefix, priority, items(query, ctx) })`; `items` returns an array or a promise, and the menu shows the quick results first.

`ctx` is `{ t, can(atom), entitled(entitlement), route }`. `can` and `entitled` read the session slice (`permissions`, `entitlements`).

## Shadow DOM

The overlay renders into the layer root inside the app root, so focus never leaves the shadow root and the keymap still sees the keys. React Aria 1.23 forwards `Enter` to the highlighted option with `document.getElementById`, which cannot see into a shadow root; `CommandList.jsx` covers that case (and does nothing when React Aria handled the key).

Not in this unit yet: recents on empty input, the theme, density, language and fullscreen commands, and the `registerContext` API (F26-U57).
