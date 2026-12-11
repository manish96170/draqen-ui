// @ts-check
// In-memory repository used by the selector tests.
import { selectPlan } from './select.mjs';

/** @type {Record<string, string>} */
export const TREE = {
  'package.json': '{}',
  '.size-limit.json': '[]',
  'perf-budget.json': '{}',
  'src/platform/shell/shell.css': '',
  'src/platform/shell/check-css.test.js': '',
  'tools/dq-css.test.js': '',
  'src/platform/theme/tokens.json': '{}',
  'src/platform/theme/tokens.css': '',
  'src/platform/theme/contrast-pairs.json': '{}',
  'src/platform/theme/tokens.test.js': '',
  'scripts/check-contrast.test.js': '',
  'src/platform/sync/schema.snapshot.json': '{}',
  'scripts/schema-snapshot.test.js': '',
  'src/platform/i18n/react.test.jsx': '',
  'src/platform/i18n/runtime.js': '',
  'src/platform/dnd/kit.js': "import { x } from './util.js';",
  'src/platform/dnd/util.js': '',
  'src/platform/dnd/kit.test.js': "import './kit.js';",
  'src/platform/dnd/__tests__/live.test.js': '',
  'src/platform/sanitize/index.js': '',
  'src/platform/sanitize/index.test.js': '',
  'src/platform/store/store.js': '',
  'src/platform/store/store.test.js': "import './store.js';",
  'src/platform/router/router.js': "import { s } from '@/platform/store/store.js';",
  'src/platform/router/router.test.js': "import './router.js';",
  'src/platform/sync/engine/index.js': '',
  'src/features/auth/gate.js': "import '../../platform/router/router.js';",
  'src/features/auth/gate.test.js': "import './gate.js';",
  'src/features/auth/feature.js': '',
  'src/features/home/feature.js': '',
  'src/features/home/Home.jsx': "import './home.css?inline';",
  'src/features/home/home.css': '',
  'src/features/home/Home.test.jsx': '',
  'src/features/orphan/data.json': '{}',
  'src/ui-kit/components/Button.jsx': '',
  'src/ui-kit/components/Button.stories.jsx': "import './Button.jsx';",
  'src/ui-kit/tokens/tokens.css': '',
  'src/platform/i18n/loader.js': "const f = import.meta.glob('/locales/*/*.json');",
  'src/platform/i18n/loader.test.js': '',
  'src/platform/README.md': '# platform',
  'locales/en/shell.json': '{}',
  'scripts/check-i18n.test.js': '',
  'scripts/gen-feature-registry.test.js': '',
  'scripts/registry-bundle.test.js': '',
  'e2e/fixtures/dnd-host.html': '<script type="module" src="/src/platform/dnd/kit.js"></script>',
  'e2e/fixtures/host-session.js': '',
  'e2e/tests/dnd/reorder.spec.js':
    "import './../../fixtures/host-session.js'; page.goto('/e2e/fixtures/dnd-host.html');",
  'e2e/tests/sanitize.spec.js': '',
  'e2e/tests/sync/idb.spec.js': "const p = '/src/platform/sync/engine/index.js';",
  'e2e/tests/shell/shell-smoke.spec.js': '',
  'e2e/tests/shell/smoke.spec.js': '',
  'e2e/tests/shell/router.spec.js': '',
  'e2e/tests/auth/auth-gate.spec.js': '',
  'docs/ADR.md': '',
  'README.md': '',
};
export const files = Object.keys(TREE);
export const read = (/** @type {string} */ p) => TREE[p] ?? '';
export const plan = (
  /** @type {string[]} */ changed,
  /** @type {Record<string,string>} */ extra = {},
) => {
  const tree = { ...TREE, ...extra };
  return selectPlan({ files: Object.keys(tree), changed, read: (p) => tree[p] ?? '' });
};
export const list = (/** @type {string} */ s) => (s ? s.split(' ') : []);
