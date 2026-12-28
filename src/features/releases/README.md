# features/releases

Owner feature: F11 (docs/features/F11-*.md, section 9 UI design). Route `/releases`.
Built on the generated `versions` client: list with search and state filter (`listVersions`), create (`createVersion`), edit and state change (`updateVersion`), delete (`deleteVersion`), detail drawer (`getPlanningVersion`) with the fix and affects scope (`listVersionIssues`). Create and delete need `version.manage`, edit needs `release.manage`, gated with `PermissionGate`.
Not mounted in the API yet, so shown disabled with "Not available yet": release notes (`generateReleaseNotes`), publishing a release (`createRelease`, `getRelease`), announcing (`announceReleaseNotes`), pipeline usage (`getPipelineUsage`) and moving unresolved issues (`moveUnresolvedIssues`).
The versions part of `/admin/labels` is not part of this unit (it uses the labels tag).
Import only `@/platform` and `@/ui-kit`; never another feature (Biome `noRestrictedImports` and the `no-cross-feature-import` plugin).
