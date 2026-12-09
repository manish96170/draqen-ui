# Feature registry

Features register themselves through one manifest per folder, so parallel lanes never edit a shared file by hand. Owner: platform lane (CODEOWNERS covers this folder and `scripts/gen-feature-registry.mjs`).

- `defineFeature.js`: `defineFeature(def)` validates and deep-freezes a manifest. Unknown keys and bad shapes throw with every problem listed.
- `registry.js`: `checkFeatures(list)` (cross-feature conflicts), `createRegistry(list)` (merged routes, navItems sorted by group, order, id, commands, shortcuts, i18n namespaces), `injectReducer(store, key, reducer, featureId)`. Pure, no React.
- `scripts/gen-feature-registry.mjs`: globs `src/features/*/feature.js` and writes `src/features/index.generated.js`.

## How to add a feature in 5 steps

1. Create `src/features/<id>/feature.js` (folder name equals `id`, kebab-case). Copy `src/features/_example/`.
2. `export default defineFeature({ id, routes, navItems, ... })` with `import { defineFeature } from '@/platform'`. Route `chunk` loaders are lazy (`() => import('./Page.jsx')`). Reducer state keys start with the camelCase id (`issue-list` -> `issueListUi`). Keep `feature.js` light: no JSX, no ui-kit import, only lazy `import()` for components.
3. Add your strings to `locales/en/<ns>.json` and list the namespace in `i18n: ['<ns>']`.
4. Run `npm run gen:registry` and commit `src/features/index.generated.js`.
5. Run `npm run lint && npm test`. `npm run check:registry` fails when the committed file is stale.

## Build-time errors

Duplicate feature id, route id or path, navItem id, command id, settingsPage id, shortcut id, reducer key; shortcut chords that clash (same chord, or one is a prefix of the other, in overlapping scope; `global` overlaps all); route paths that differ only by param name (`/t/:id` vs `/t/:key`); navItems or settingsPages pointing at an unknown route; `id` different from the folder name.

## Generated file

`src/features/index.generated.js` is committed, in id order, with a `generated: do not edit` header. On a merge conflict in it, take either side, then run `npm run gen:registry` and commit. There is no merge driver.

## Dev-only features

`dev: true` keeps a feature out of `features`. It is listed in `devFeatureLoaders`, which is `[]` when `import.meta.env.DEV` is false, so production bundles do not contain it. `_example` uses this.
