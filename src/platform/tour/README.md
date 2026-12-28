# platform/tour (TOUR-core)

Lazy product-tour engine (plan: `docs/ui/ONBOARDING-TOUR.md` in the docs repo). Nothing here is in the boot chunk:
it is its own `tour-kit` chunk with its own `size-limit` entry. Import it only through `import('@/platform/tour')`.

- `tour-machine.js` pure state machine; `tour-registry.js` definitions (`TourDef`, steps with `id`, `target`, `titleKey`,
  `bodyKey`, optional `route`, `optional`, `advanceOn`, `when`); `tour-targets.js` lookup by `[data-tour-id]` in the active root.
- `TourLayer.jsx` spotlight, non-modal card, polite live region, Esc, arrow keys (RTL-aware), focus restore;
  `@floating-ui/dom` positions the card. `TourRunner.jsx` is the first-run gate and error isolation.
- `tour-settings.js` keys `tour.enabled` (admin), `tour.disabled` (user), `tour.completed`. TODO: the settings registry and
  durable prefs are not available yet, so values live in memory (optional `kv` shape for persistence); no localStorage.
- Strings: `locales/en/tour.json`. Test fixture tour: `fixtures.js` (the real steps are TOUR-pilot).
- Training sandbox (later) must obey TI-R1..TI-R15 (TRAINING-GUIDES.md section 11); the tour never stores or shows training data.
