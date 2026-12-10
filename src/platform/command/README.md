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

Not built yet: recents on empty input, the theme, density, language and fullscreen commands.

## Context API (F26-U57)

`registry.registerContext({ scope, targets, commands, pill?, priority? })` tells the menu what the user is looking at and returns a function that removes it. In React, `useCommandContext(spec)` (from `@/platform`, memoise `spec`; `null` registers nothing) does the same while the component is mounted. The active context is the one with the highest `priority`, then the newest, so a selection (`priority: 1`) replaces the open issue while it exists and the issue returns when the selection clears.

- `commands(targets, ctx)` returns ordinary commands; they run with `ctx.context = { scope, targets }`, are filtered by `atom`, `entitlement` and `when` like any command, and rank above every other source (section `actions` unless set). Prefix modes (`i foo`) skip the context.
- The pill above the input reads `pill: { labelKey, params }` (a feature key; annotate dynamic keys with `// i18n-key:`) or, without `pill`, "n items" from `targets.length`. The dialog is described by the pill.
- Code: `registry.js` holds the registrations (first-load, a few lines); `command-context/context.js` and `pill.jsx` load with the menu; `use-command-context.js` is the hook and the registry context the shell provides to pages.
