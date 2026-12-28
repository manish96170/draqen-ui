# features/customers

Owner feature: F14 (docs/features/F14-*.md, section 9 UI design).
Route `/customers`: the customer organisation list (search, status filter, sort, keyset paging), create, edit and archive, and a detail drawer that reads contacts, domains and notes. Generated `customers` client only (`api.js`); merge, import, health explanation, tiers admin and the write side of contacts, domains and notes stay disabled with "Not available yet".
Import only `@/platform` and `@/ui-kit`; never another feature (Biome `noRestrictedImports` and the `no-cross-feature-import` plugin).
