# Reorder kit (F26-U45)

Keyboard and announcement part of drag and drop (design-system 4.4). Plain JS, no library; it does not move
anything itself. Pointer drag stays with the own `primitives/dnd` engine (F26 SL1).

| File                    | What                                                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useReorderKeyboard.js` | `useReorderKeyboard({ ids, nameOf, onMove })` returns `itemProps(id)`, `handleProps(id, 'up' \| 'down')`, `message`, `liftedId`.                              |
| `ReorderLiveRegion.jsx` | Visually hidden polite live region; render once beside the list, in the same root (works in a shadow root).                                                   |
| `moveItem.js`           | `moveItem` (pure array move), `moveNode` (`moveBefore()` when present, else `before()` / `append()`).                                                         |
| `reorder-intent.js`     | Key to intent: `Space` lift, arrows step, `Home`/`End`, `Space`/`Enter` drop, `Esc` cancel; `Alt+Arrow` step and `Alt+Shift+Arrow` first/last without a lift. |

Moves are announced after 500 ms of quiet; lift, drop and cancel are announced at once. The moved item keeps
focus. Strings live in the `dnd` namespace (`locales/en/dnd.json`).
