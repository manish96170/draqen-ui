# Shell menus (F26-U54)

Workspace menu (name button at the top of the sidebar, staff layout only), user menu (avatar and name at the bottom of the sidebar), the Switch workspace list dialog and the Log out prompt. Spec: `ui/shell.md` 2.3.

Everything here is one lazy chunk (`Menus.jsx`, loaded by the sidebar after the first render): the first-load bundle only carries the two keymap entries and the lazy import. React Aria `Menu`, `Popover`, `ListBox` and `Modal` render into the app's layer root, so they work inside the shadow root and in light mode.

| File                    | What                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Menus.jsx`             | Entry of the chunk: `kind="top"` (workspace menu, shortcuts, commands, dialogs) or `kind="bottom"` (user menu).          |
| `WorkspaceMenu.jsx`     | Settings (`G S`), Invite and manage members (`admin.access`), Switch workspace (`O W`, two or more workspaces), Log out. |
| `UserMenu.jsx`          | Profile and Preferences (staff), theme, language, Log out. Customers get theme, language and Log out only.               |
| `WorkspaceSwitcher.jsx` | List dialog; the choice is announced as `draqen:switch-workspace` `{ workspaceId }`, the host does the switch.           |
| `LogoutPrompt.jsx`      | "N unsynced changes" prompt (D-F26-5): Stay, or Discard and log out.                                                     |
| `MenusHost.jsx`         | Binds `G S` and `O W`, registers the command menu entries (Settings, Switch workspace, Log out).                         |
| `controller.js`         | Shared state (dialogs, logout flow), one per keymap. `model.js` has the entry rules as pure data.                        |

## Rules

- Log out never ends the session: it raises `draqen:sign-out` after the unsynced-changes prompt. It has no key binding (Alt+Shift+letter is forbidden); only the two menus and the command menu entry.
- **Stub:** the pending mutation count is `0` until the mutation queue exists (F26-U18). It replaces `pending` in `controller.js`; the prompt and the flow are tested with a fake count.
- Theme and language apply at once and are announced as `draqen:preference-change` `{ key: 'theme' | 'language', value }`. Persisting them belongs to the preferences unit (F03).
- The session slice may carry `workspaces: [{ id, name }]`; the switcher needs two or more. The host flag `features.workspaceSwitcher` is not wired yet.
- `memberType` `customer` or `guest` gets the reduced layout (no workspace menu).
