// @ts-check
import { describe, expect, it } from 'vitest';
import { plan, list } from './fixture.mjs';
import { I18N_REPO_TESTS, MAX_UNIT_FILES, PATH_TESTS, REGISTRY_TESTS } from './rules.mjs';

describe('selection rules', () => {
  it('docs and markdown only: lint only', () => {
    const p = plan(['README.md', 'docs/ADR.md', 'src/platform/README.md']);
    expect(p).toMatchObject({
      full: false,
      runUnit: false,
      runE2eSmoke: false,
      runE2eBrowsers: false,
      runBuild: false,
      unitScope: '',
      e2eSpecs: '',
    });
    expect(p.reasons[0]).toMatch(/lint only/);
  });

  it.each([
    ['package.json'],
    ['package-lock.json'],
    ['vite.config.js'],
    ['vitest.config.js'],
    ['playwright.config.js'],
    ['eslint.config.js'],
    ['jsconfig.json'],
    ['.github/workflows/ci.yml'],
    ['tools/ci/impact.mjs'],
    ['scripts/gen-tokens.mjs'],
    ['eslint-rules/no-raw-html.js'],
    ['src/ui-kit/tokens/tokens.css'],
    ['src/element/DraqenApp.js'],
    ['src/app/boot.jsx'],
    ['src/main.js'],
    ['index.html'],
  ])('shared infrastructure %s is FULL', (f) => {
    const p = plan([f]);
    expect(p).toMatchObject({
      full: true,
      runUnit: true,
      runE2eSmoke: true,
      runE2eBrowsers: true,
      unitScope: 'all',
      e2eSpecs: 'all',
    });
    expect(p.reasons[0]).toMatch(/shared infrastructure/);
  });

  it('a path nobody maps is FULL', () => {
    expect(plan(['CODEOWNERS.txt']).reasons[0]).toMatch(/unmapped path/);
    expect(plan(['src/platform/dnd/kit.js', 'weird.bin']).full).toBe(true);
  });

  it('a path that cannot be passed safely is FULL', () => {
    expect(plan(['src/platform/dnd/a b.js']).reasons[0]).toMatch(/unusual path/);
  });

  it('no changed files is FULL', () => {
    expect(plan([]).full).toBe(true);
  });

  it('src change: tests of the changed directory and of the importers, build always', () => {
    const p = plan(['src/platform/dnd/util.js']);
    expect(p.full).toBe(false);
    expect(list(p.unitScope)).toEqual([
      'src/platform/dnd/__tests__/live.test.js',
      'src/platform/dnd/kit.test.js',
    ]);
    expect(p.runBuild).toBe(true);
    expect(p.runE2eBrowsers).toBe(false);
  });

  it('importers in other directories are selected transitively', () => {
    const p = plan(['src/platform/store/store.js']);
    expect(list(p.unitScope)).toEqual([
      'src/features/auth/gate.test.js',
      'src/platform/router/router.test.js',
      'src/platform/store/store.test.js',
    ]);
  });

  it('a changed test file selects itself and nothing else', () => {
    const p = plan(['src/platform/sanitize/index.test.js']);
    expect(p.unitScope).toBe('src/platform/sanitize/index.test.js');
    expect(p.e2eSpecs).toBe('');
    expect(p.runE2eSmoke).toBe(false);
  });

  it('a change with no test around it skips unit but still builds', () => {
    const p = plan(['src/ui-kit/components/Button.jsx']);
    expect(p.runUnit).toBe(false);
    expect(p.runBuild).toBe(true);
  });

  it('a changed feature.js adds the registry tests', () => {
    expect(plan(['src/features/home/feature.js']).unitScope).toContain(
      'scripts/registry-bundle.test.js',
    );
  });

  it('a changed feature.js also runs the i18n checker test (it derives owners from manifests)', () => {
    expect(list(plan(['src/features/home/feature.js']).unitScope)).toEqual(
      expect.arrayContaining(I18N_REPO_TESTS),
    );
  });

  it('asset imports (query strings) link css to its component tests', () => {
    expect(list(plan(['src/features/home/home.css']).unitScope)).toContain(
      'src/features/home/Home.test.jsx',
    );
  });

  it('a locale change runs the i18n tests, the registry tests, every spec, and importers through import.meta.glob', () => {
    const p = plan(['locales/en/shell.json']);
    expect(list(p.unitScope)).toEqual(
      expect.arrayContaining([
        'scripts/check-i18n.test.js',
        'src/platform/i18n/loader.test.js',
        ...REGISTRY_TESTS,
      ]),
    );
    expect(p.e2eSpecs).toBe('all');
  });

  it('more test files than the cap run the whole unit suite', () => {
    const extra = Object.fromEntries(
      Array.from({ length: MAX_UNIT_FILES + 1 }, (_, k) => [`src/platform/dnd/t${k}.test.js`, '']),
    );
    expect(plan(['src/platform/dnd/util.js'], extra).unitScope).toBe('all');
  });
});

describe('e2e mapping', () => {
  it('maps areas to their specs', () => {
    expect(plan(['src/platform/sanitize/index.js']).e2eSpecs).toBe('e2e/tests/sanitize.spec.js');
    expect(plan(['src/platform/sync/engine/index.js']).e2eSpecs).toBe('e2e/tests/sync/idb.spec.js');
    expect(plan(['src/platform/dnd/kit.js']).e2eSpecs).toBe('e2e/tests/dnd/reorder.spec.js');
  });

  it('router runs the shell and auth specs', () => {
    const specs = list(plan(['src/platform/router/router.js']).e2eSpecs);
    expect(specs).toContain('e2e/tests/shell/router.spec.js');
    expect(specs).toContain('e2e/tests/auth/auth-gate.spec.js');
    expect(specs).not.toContain('e2e/tests/dnd/reorder.spec.js');
  });

  it('a feature runs its own spec directory plus the smoke specs', () => {
    expect(list(plan(['src/features/auth/gate.js']).e2eSpecs)).toEqual(
      [
        'e2e/tests/auth/auth-gate.spec.js',
        'e2e/tests/shell/router.spec.js',
        'e2e/tests/shell/shell-smoke.spec.js',
        'e2e/tests/shell/smoke.spec.js',
      ]
        .filter((s) => s !== 'e2e/tests/shell/router.spec.js')
        .sort(),
    );
    expect(list(plan(['src/features/home/Home.jsx']).e2eSpecs)).toEqual([
      'e2e/tests/shell/shell-smoke.spec.js',
      'e2e/tests/shell/smoke.spec.js',
    ]);
  });

  it('a source file outside the map runs every spec on Chromium', () => {
    expect(plan(['src/ui-kit/components/Button.jsx']).e2eSpecs).toBe('all');
    expect(plan(['src/platform/store/store.js']).e2eSpecs).toBe('all');
  });

  it('a changed spec runs itself; a fixture runs the specs that use it', () => {
    expect(plan(['e2e/tests/sanitize.spec.js']).e2eSpecs).toBe('e2e/tests/sanitize.spec.js');
    expect(plan(['e2e/fixtures/dnd-host.html']).e2eSpecs).toBe('e2e/tests/dnd/reorder.spec.js');
    expect(plan(['e2e/fixtures/host-session.js']).e2eSpecs).toBe('e2e/tests/dnd/reorder.spec.js');
  });

  it('a fixture nobody uses runs every spec', () => {
    expect(plan(['e2e/fixtures/new.html'], { 'e2e/fixtures/new.html': '' }).e2eSpecs).toBe('all');
  });

  it('selecting every spec collapses to all', () => {
    expect(
      plan([
        'src/features/auth/gate.js',
        'src/platform/dnd/kit.js',
        'src/platform/sanitize/index.js',
        'src/platform/sync/engine/index.js',
        'src/platform/router/router.js',
      ]).e2eSpecs,
    ).toBe('all');
  });
});

describe('fail closed', () => {
  it('an unresolved relative import in src makes the graph unusable: FULL', () => {
    const p = plan(['src/platform/dnd/util.js'], {
      'src/platform/dnd/bad.js': "import './missing.js';",
    });
    expect(p.full).toBe(true);
    expect(p.reasons[0]).toMatch(/import graph incomplete/);
  });

  it('a computed dynamic import in src: FULL', () => {
    expect(
      plan(['src/platform/dnd/util.js'], {
        'src/platform/dnd/dyn.js': 'const m = await import(name);',
      }).full,
    ).toBe(true);
    expect(
      plan(['src/platform/dnd/util.js'], {
        'src/platform/dnd/dyn.js': 'await import(`./${n}.js`);',
      }).full,
    ).toBe(true);
  });

  it('generated files and bare packages are not unresolved', () => {
    const p = plan(['src/platform/dnd/util.js'], {
      'src/platform/dnd/g.js':
        "import r from 'react'; import i from '../../features/index.generated.js';",
    });
    expect(p.full).toBe(false);
  });

  it('incomplete graph does not matter for a docs-only change', () => {
    expect(plan(['README.md'], { 'src/a.js': "import './missing.js';" }).full).toBe(false);
  });
});

describe('tests that read files by path', () => {
  it.each([
    [
      'src/platform/shell/shell.css',
      ['src/platform/shell/check-css.test.js', 'tools/dq-css.test.js'],
    ],
    [
      'src/features/home/home.css',
      ['src/platform/shell/check-css.test.js', 'tools/dq-css.test.js'],
    ],
    [
      'src/platform/theme/tokens.json',
      ['scripts/check-contrast.test.js', 'src/platform/theme/tokens.test.js'],
    ],
    ['src/platform/theme/contrast-pairs.json', ['scripts/check-contrast.test.js']],
    [
      'src/platform/theme/tokens.css',
      ['scripts/check-contrast.test.js', 'src/platform/theme/tokens.test.js'],
    ],
    ['src/platform/sync/schema.snapshot.json', ['scripts/schema-snapshot.test.js']],
    ['src/platform/i18n/runtime.js', ['src/platform/i18n/react.test.jsx']],
    ['src/features/home/feature.js', [...REGISTRY_TESTS, ...I18N_REPO_TESTS]],
    ['locales/en/shell.json', REGISTRY_TESTS],
  ])('%s selects its path-scanning tests', (changed, tests) => {
    expect(list(plan([changed]).unitScope)).toEqual(expect.arrayContaining(tests));
  });

  it('every mapped test exists in the repository', () => {
    for (const [, tests] of PATH_TESTS) for (const t of tests) expect(t).toMatch(/\.test\.jsx?$/);
  });
});

describe('budget files: build only', () => {
  it.each(['.size-limit.json', 'perf-budget.json'])('%s runs the build and nothing else', (f) => {
    const p = plan([f]);
    expect(p).toMatchObject({
      full: false,
      runBuild: true,
      runUnit: false,
      runE2eSmoke: false,
      runE2eBrowsers: false,
      unitScope: '',
      e2eSpecs: '',
    });
    expect(p.reasons[0]).toMatch(/build and size budget only/);
  });

  it('beside docs it stays build only; beside source it changes nothing about unit and e2e', () => {
    expect(plan(['.size-limit.json', 'README.md'])).toMatchObject({
      runBuild: true,
      runUnit: false,
    });
    const withSrc = plan(['.size-limit.json', 'src/platform/dnd/util.js']);
    expect(withSrc.unitScope).toBe(plan(['src/platform/dnd/util.js']).unitScope);
    expect(withSrc.e2eSpecs).toBe(plan(['src/platform/dnd/util.js']).e2eSpecs);
  });

  it('beside a shared file the plan is still FULL', () => {
    expect(plan(['.size-limit.json', 'package.json']).full).toBe(true);
  });

  it('plain docs still skip the build', () => {
    expect(plan(['README.md']).runBuild).toBe(false);
  });
});
