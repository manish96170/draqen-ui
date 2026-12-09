# Chrome (F26-U07)

| File                     | What                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ShortcutHelpHost.jsx`   | First-load part: the `?` binding (`app.shortcut_help`), the "Show keyboard shortcuts" command source and the open state. Loads the dialog on first use.                  |
| `ShortcutHelp.jsx`       | Lazy dialog (React Aria `Modal` and `Dialog`, rendered into the layer root, so it works in a shadow root). Installs `shortcut-help.css` into the app root while mounted. |
| `shortcut-help-model.js` | `buildShortcutHelp`: rows from the keymap, grouped by scope (global first), platform-aware labels, permission filtered. Pure.                                            |
