# features/customer-portal

Owner feature: F14 (docs/features/F14-*.md, section 9 UI design).
Contents (created by that feature's work units): `feature.js` (routes, entities, shortcuts), `shortcuts.json`, `i18n/<lang>.json`, components <= 150 lines.
Import only `@/platform` and `@/ui-kit`; never another feature (Biome `noRestrictedImports` and the `no-cross-feature-import` plugin).
