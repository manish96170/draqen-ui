# Feature registry

Features register themselves through one manifest per folder, so parallel lanes never edit a shared file by hand. Owner: platform lane (CODEOWNERS covers this folder and `scripts/gen-feature-registry.mjs`).

- `defineFeature.js`: `defineFeature(def)` validates and deep-freezes a manifest. Unknown keys and bad shapes throw with every problem listed.
- `registry.js`: `checkFeatures(list)` (cross-feature conflicts), `createRegistry(list)` (merged routes, navItems sorted by group, order, id, commands, shortcuts, i18n namespaces), `injectReducer(store, key, reducer, featureId)`. Pure, no React.
- `scripts/gen-feature-registry.mjs`: globs `src/features/*/feature.js` and writes the git-ignored `src/features/index.generated.js`. `--check` only validates.

## How to add a feature in 5 steps

1. Create `src/features/<id>/feature.js` (folder name equals `id`, kebab-case). Copy `src/features/_example/`.
2. `export default defineFeature({ id, routes, navItems, ... })` with `import { defineFeature } from '@/platform'`. Route `chunk` loaders are lazy (`() => import('./Page.jsx')`). Reducer state keys start with the camelCase id (`issue-list` -> `issueListUi`). Keep `feature.js` light: no JSX, no ui-kit import, only lazy `import()` for components.
3. Add your strings to `locales/en/<ns>.json` and list the namespace in `i18n: ['<ns>']`. Namespace ownership is derived from this field (no shared list); two features cannot declare the same namespace.
   Settings pages may set `group` to `personal`, `issues`, `projects`, `features`, `integrations`, or `administration`; omitted means Administration. The reserved settings page id `notifications` is placed in Personal and is available to customers with its required permission. Supply an `atom` on the page or its route guard: entries without one are hidden. Feature route wrapping remains deferred.
4. Run `npm run check:registry` (also part of `npm run lint` and CI).
5. Run `npm run lint && npm test`. Nothing generated is committed.

## Build-time errors

Duplicate feature id, route id or path, navItem id, command id, settingsPage id, shortcut id, reducer key; shortcut chords that clash (same chord, or one is a prefix of the other, in overlapping scope; `global` overlaps all); route paths that differ only by param name (`/t/:id` vs `/t/:key`); navItems or settingsPages pointing at an unknown route; `id` different from the folder name.

## Generated file (not committed)

`src/features/index.generated.js` is git-ignored, so two lanes adding features never conflict on it. `npm run dev|build|build:standalone|test|test:watch|test:e2e|lint|typecheck|stories` regenerate it first (npm `pre` scripts), and vitest regenerates it in its global setup. On a fresh clone `npm ci && npm test` just works. Run `npm run gen:registry` by hand only if you use a tool that skips npm scripts.

## More rules

- Reducer state prefixes must be unique: `a1` and `a-1`, or `_x` and `x`, collide.
- Names like `constructor`, `prototype`, `__proto__`, `toString`, `hasOwnProperty` are rejected as feature ids, i18n namespaces and reducer keys.
- Route paths may not contain `.` or `..` segments. Duplicate and ambiguous path checks ignore case (`/Q` and `/q` collide).
- A route on `/` or a root catch-all (`/*`) needs `owner: 'shell'` on the feature. Only the shell feature sets it.

## Dev-only features

`dev: true` keeps a feature out of `features`. It is listed in `devFeatureLoaders`, which is `[]` when `import.meta.env.DEV` is false, so production bundles do not contain it. `_example` uses this.
