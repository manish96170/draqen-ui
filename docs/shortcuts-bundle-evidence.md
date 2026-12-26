# Shortcuts bundle comparison

Measured with `npm ci` and `npm run build` on `origin/main` (`02a588c`), the original slice (`afde3a7`), and the conditional-virtualizer follow-up. Each cell is gzip level 9 bytes for `dist/chunks/*.js` (no source maps). Names omit content hashes; slash-separated values are separate files with the same stem. `–` means absent. The full hashed-filename lists and build logs are in `u22c-size-investigation-files.tsv` and `u22c-size-investigation-*.log` under the session's `opencode/draqen/manish` temporary directory.

| Chunk | main | original slice | conditional virtualizer |
| --- | ---: | ---: | ---: |
| AccessibilitySection | 341 | 339 | 341 |
| AppearanceSection | 1220 | 1222 | 1219 |
| BehaviourSection | 478 | 475 | 477 |
| BottomTabs | 2961 | 2518 | 2518 |
| ChordHint | 446 | 443 | 447 |
| CustomerBottom | 610 | 608 | 608 |
| CustomerLayout | 2371 | 2370 | 2370 |
| Customize | 1045 | 1043 | 1046 |
| LayoutSection | 472 | 474 | 476 |
| Menus | 6177 | 6171 | 6174 |
| NavHistory | 2960 | 2957 | 2960 |
| NotFound | 1312 | 1311 | 1311 |
| PhoneLayout | 1354 | 1352 | 1356 |
| ProbeDialog | 439 | 437 | 436 |
| ShortcutHelp | 2166 | 2165 | 2168 |
| ShortcutsSection | – | 7372 | 5006 |
| ShortcutsVirtualList | – | – | 3029 |
| TranslationSection | 573 | 570 | 571 |
| a11y | 467 | 467 | 467 |
| auth | 428 | 428 | 428 |
| boot | 28946 | 29050 | 29052 |
| collectors | 1630 | 1630 | 1628 |
| common | 1504 | 1504 | 1504 |
| core | 98595 | 98595 | 98595 |
| dnd | 373 | 373 | 373 |
| dompurify | 12602 | 12602 | 12602 |
| engine | 7109 | 7109 | 7109 |
| errors | 518 | 518 | 518 |
| example | 196 | 196 | 196 |
| features | 343 | 343 | 343 |
| history-store | 1368 / 1368 | 1368 / 1368 | 1368 / 1368 |
| http | 1588 | 1590 | 1592 |
| hud | 1450 | 1449 | 1453 |
| index | 1626 / 2279 | 1624 / 2281 | 1624 / 2281 |
| initial-focus | 306 | 306 | 306 |
| loader | 389 | 389 | 389 |
| locale-map | 730 | 730 | 730 |
| mock-provider | 562 | 562 | 562 |
| modal-layer | – | 688 | 690 |
| prefs | 1423 | 1806 | 1806 |
| prefs-layout-store | 138 | 138 | 138 |
| prefs-start | 3748 | 3935 | 3936 |
| pseudo | 1044 | 1044 | 1044 |
| rac-CommandMenu | 7097 | 6837 | 6840 |
| rac-Dialog | 36501 | 36500 | 36502 |
| rac-ListBox | 4665 | 4661 | 4660 |
| rac-Modal | 1808 | 1803 | 1803 |
| rac-PrefField | 13076 | 13084 | 13087 |
| rac-PreferencesPage | 7768 | 7792 | 7798 |
| rac-animation | 18890 | 18888 | 18889 |
| rac-index | 4180 | 4177 | 4181 |
| rac-useFormValidation | 1906 | 1905 | 1903 |
| react | 1274 | 1274 | 1274 |
| reorder-kit | 1951 | 1951 | 1951 |
| rtl | 263 | 263 | 263 |
| runtime | 5942 | 5942 | 5942 |
| sanitize | 179 / 2003 | 179 / 2003 | 179 / 2003 |
| saved-overrides | – | 879 | 880 |
| screens | 1896 | 1895 | 1897 |
| shell | 1438 | 1438 | 1438 |
| start | 2584 | 2584 | 2583 |
| use-ime-safe-enter | – | 462 | 462 |

## Interpretation

- The original Preferences budget grew from 29.24 to 38.09 kB. Its main new contributors are `ShortcutsSection` (7,372 B), `saved-overrides` (879 B), the English `prefs` catalogue (+383 B), and the lazy preference service (+187 B); other changes are small.
- The source maps put `saved-overrides.js` only in its new chunk. It imports the existing chord/conflict implementation from boot, rather than duplicating it. The catalogue `shortcuts.json` is not bundled into the section: rows come from the live keymap registry.
- The original section included `VirtualList`, `Dialog` and `Input`; React Aria itself is reused from existing shared `rac-*` chunks. The virtualizer is now dynamically imported only for groups over 60 rows. Its separately measured 3,029 B stays in the Preferences budget: a short list avoids those bytes, but counting all possible chunks increases the aggregate from 38.09 to about 38.76 kB because separately compressed chunks have overhead.
- `OverlayHead` and `modal-layer` moved out of `BottomTabs` into the shared `modal-layer` chunk. The IME helper moved out of `rac-CommandMenu` into `use-ime-safe-enter`; both remain shared rather than being charged to Preferences. They are now explicitly counted in the shared React Aria/interaction budget so splitting does not escape a budget.
- Boot rose from 28,946 to 29,052 B gzip (displayed as 28.95 to 29.05 kB). The changes are the preference-to-keymap handoff, capture interception and active-key lookup; the collision and preference processing remains in lazy chunks. No new catalogue or virtualizer is included in boot.
