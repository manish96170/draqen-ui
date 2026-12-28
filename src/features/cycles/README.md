# features/cycles

Owner feature: F11 (docs/features/F11-*.md, section 9 UI design). Route `/team/:team/cycles`.
Built: grouped list (current, upcoming, cooldown, completed), create (`createCycle`), detail drawer (`getCycle`, read-only `getCycleCapacity`), completion preview (`previewCycleCompletion`), delete (`deleteCycle`), gated by `cycle.manage` and `cycle.complete` with `PermissionGate`.
Not mounted in the API yet, so shown disabled with "Not available yet": edit (`updateCycle`), capacity edit (`putCycleCapacity`), complete (`completeCycle`), undo (`undoCycleCompletion`), review note (`getCycleReview`, `patchCycleReview`), charts (`getCycleSnapshots`, `getTeamCycleStats`).
Uses only the generated client (`generated/cycles.ts`, `generated/navigation.ts` for the team key to id lookup), loaded from the lazy page chunk. Import only `@/platform` and `@/ui-kit`; never another feature (Biome `noRestrictedImports` and the `no-cross-feature-import` plugin).
