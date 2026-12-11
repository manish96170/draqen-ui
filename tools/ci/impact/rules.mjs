// @ts-check
// Constants and predicates of the impact selector (see ../impact.mjs).

/**
 * @typedef {object} Plan
 * @property {boolean} full everything runs (all unit tests, all specs, every browser)
 * @property {boolean} runUnit
 * @property {boolean} runE2eSmoke Playwright on Chromium
 * @property {boolean} runE2eBrowsers Playwright on Firefox and WebKit
 * @property {boolean} runBuild library + standalone build and the size budget
 * @property {string} unitScope `all`, empty (none) or space separated test files
 * @property {string} e2eSpecs `all`, empty (none) or space separated spec files
 * @property {string[]} reasons one line per rule that fired
 */

/** Largest list passed to vitest as filters; above it the whole suite runs. */
export const MAX_UNIT_FILES = 150;
/** Boot sanity specs: they run for every source change that has no closer spec. */
export const SMOKE_SPECS = ['e2e/tests/shell/shell-smoke.spec.js', 'e2e/tests/shell/smoke.spec.js'];
/** Unit tests that guard the feature registry; they run when a `feature.js` changes. */
export const REGISTRY_TESTS = [
  'scripts/gen-feature-registry.test.js',
  'scripts/registry-bundle.test.js',
];
/** Tests that read the catalogues: they run when a file under `locales/` changes. Prefix match. */
export const LOCALE_TESTS = ['src/platform/i18n/', 'scripts/check-i18n'];

/** Paths whose change can alter every suite: FULL. [pattern, why] */
export const SHARED = /** @type {Array<[RegExp, string]>} */ ([
  [/^package(-lock)?\.json$/, 'dependencies'],
  [/^(vite|vitest|playwright|eslint)\.config\.[cm]?js$/, 'tool configuration'],
  [/^(js|ts)config[^/]*\.json$/, 'type configuration'],
  [/^(\.size-limit|perf-budget)\.json$/, 'size or perf budget'],
  [/^\.(tool-versions|prettierrc[^/]*|prettierignore|editorconfig|gitignore)$/, 'tooling files'],
  [/^\.github\//, 'CI configuration'],
  [/^(tools|scripts|eslint-rules)\//, 'build, lint and CI tooling'],
  [/^(public|testdata|dev)\//, 'shared data and assets'],
  [/^index\.html$/, 'standalone host page'],
  [/^src\/(app|element)\//, 'app boot and custom element'],
  [/^src\/(main\.js|main\.test\.js|env\.d\.ts)$/, 'library entry'],
  [/^src\/ui-kit\/(tokens|styles)\//, 'design tokens and styles'],
]);

/** Area map: source prefix -> specs it can break (a trailing `/` means the directory). Outside the map: every spec. */
export const AREA_SPECS = /** @type {Array<[RegExp, string[]]>} */ ([
  [/^src\/platform\/dnd\//, ['e2e/tests/dnd/']],
  [/^src\/platform\/sanitize\//, ['e2e/tests/sanitize.spec.js']],
  [/^src\/platform\/sync\//, ['e2e/tests/sync/']],
  [/^src\/platform\/telemetry\//, ['e2e/tests/shell/telemetry.spec.js', ...SMOKE_SPECS]],
  [
    /^src\/platform\/(router|menus|command|command-context|keymap)\//,
    ['e2e/tests/shell/', 'e2e/tests/auth/'],
  ],
  [/^src\/features\/auth\//, ['e2e/tests/auth/', ...SMOKE_SPECS]],
]);

export const SCANNED = /^(src|e2e|scripts|tools|eslint-rules)\/.*\.(m?jsx?|cjs|html)$/;
export const SAFE_PATH = /^[\w./@-]+$/;
export const isTest = (/** @type {string} */ p) => /\.(test|spec)\.(m?jsx?|cjs)$/.test(p);
export const isSpec = (/** @type {string} */ p) => /^e2e\/tests\/.*\.spec\.(m?jsx?|cjs)$/.test(p);
export const isDoc = (/** @type {string} */ p) =>
  /\.md$/.test(p) || p.startsWith('docs/') || p === 'LICENSE';

/** @param {string} reason @returns {Plan} */
export function fullPlan(reason) {
  return {
    full: true,
    runUnit: true,
    runE2eSmoke: true,
    runE2eBrowsers: true,
    runBuild: true,
    unitScope: 'all',
    e2eSpecs: 'all',
    reasons: [reason],
  };
}

/** @param {string} reason @returns {Plan} lint only */
export function lintOnlyPlan(reason) {
  return {
    full: false,
    runUnit: false,
    runE2eSmoke: false,
    runE2eBrowsers: false,
    runBuild: false,
    unitScope: '',
    e2eSpecs: '',
    reasons: [reason],
  };
}
