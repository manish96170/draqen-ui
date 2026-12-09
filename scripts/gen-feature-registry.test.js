import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildRegistry, featureFolders, renderRegistry } from './gen-feature-registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'gen-feature-registry.mjs');
/** @type {string[]} */
const dirs = [];

/**
 * Builds a repo-shaped tree under tmp/: src/features/<folder>/feature.js (manifest literal
 * bodies, run by plain Node so no imports) and locales/en/<ns>.json for each name in `locales`.
 * @param {Record<string, string>} features @param {string[]} [locales]
 */
function fixture(features, locales = []) {
  // Inside the repo (git-ignored tmp/): in-process imports through Vite only load files under the root.
  fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
  const root = fs.mkdtempSync(path.join(ROOT, 'tmp', 'reg-'));
  dirs.push(root);
  fs.writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
  fs.mkdirSync(path.join(root, 'src', 'features'), { recursive: true });
  for (const [folder, body] of Object.entries(features)) {
    const dir = path.join(root, 'src', 'features', folder);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'feature.js'), `export default ${body};\n`);
  }
  fs.mkdirSync(path.join(root, 'locales', 'en'), { recursive: true });
  for (const ns of locales) {
    fs.writeFileSync(path.join(root, 'locales', 'en', `${ns}.json`), `{"${ns}.a.b.c":"x"}`);
  }
  return root;
}
/** @param {string} id @param {string} p */
const route = (id, p) => `{ id: '${id}', path: '${p}', chunk: () => Promise.resolve({}) }`;
/** @param {string[]} args @param {string} root */
const run = (args, root) =>
  spawnSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' });

afterEach(() => {
  vi.restoreAllMocks();
  dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
});

describe('a fresh checkout', () => {
  it('does not commit the generated index and ignores it', () => {
    const tracked = spawnSync('git', ['ls-files', 'src/features/index.generated.js'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    if (tracked.status === 0) expect(tracked.stdout.trim()).toBe('');
    expect(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8')).toContain(
      'src/features/index.generated.js',
    );
  });

  it('generates the index with no manual step, then is unchanged on a second run', () => {
    const root = fixture({ real: `{ id: 'real' }` });
    const out = path.join(root, 'src/features/index.generated.js');
    expect(fs.existsSync(out)).toBe(false);
    expect(run([], root).stdout).toContain('written');
    expect(fs.readFileSync(out, 'utf8')).toContain('export const features = [f_real];');
    expect(run([], root).stdout).toContain('unchanged');
  });

  it('every dev, build, test, lint and typecheck entry point regenerates it first', () => {
    const { scripts } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const entries = ['dev', 'build', 'build:standalone', 'test', 'test:watch', 'test:e2e'];
    for (const name of [...entries, 'lint', 'typecheck', 'stories', 'stories:build']) {
      expect(scripts[`pre${name}`], `pre${name}`).toContain('gen-feature-registry.mjs');
    }
    expect(scripts['check:registry']).toContain('--check');
  });
});

describe('registry generation', () => {
  it('the real tree generates without errors', async () => {
    expect((await buildRegistry()).errors).toEqual([]);
  });

  it('is deterministic and sorted by id regardless of discovery order', async () => {
    const root = fixture({ zed: `{ id: 'zed' }`, alpha: `{ id: 'alpha' }`, mid: `{ id: 'mid' }` });
    const [one, two] = [await buildRegistry(root), await buildRegistry(root)];
    expect(one.errors).toEqual([]);
    expect(one.source).toBe(two.source);
    expect(one.source.startsWith('// generated: do not edit')).toBe(true);
    expect(one.source).toContain('export const features = [f_alpha, f_mid, f_zed];');
  });

  it('sorts even when the directory listing comes back unsorted', async () => {
    const root = fixture({ zed: `{ id: 'zed' }`, alpha: `{ id: 'alpha' }`, mid: `{ id: 'mid' }` });
    const real = fs.readdirSync.bind(fs);
    vi.spyOn(fs, 'readdirSync').mockImplementation(
      /** @type {any} */ (
        (/** @type {any} */ dir, /** @type {any} */ opts) => real(dir, opts).reverse()
      ),
    );
    const featuresDir = path.join(root, 'src', 'features');
    expect(fs.readdirSync(featuresDir)[0]).not.toBe(featureFolders(featuresDir)[0]);
    expect(featureFolders(featuresDir)).toEqual(['alpha', 'mid', 'zed']);
    expect((await buildRegistry(root)).source).toContain('[f_alpha, f_mid, f_zed]');
  });

  it('excludes dev features from `features` and lists them as dev-only loaders', async () => {
    const root = fixture({ real: `{ id: 'real' }`, demo: `{ id: 'demo', dev: true }` });
    const { source } = await buildRegistry(root);
    expect(source).toContain('export const features = [f_real];');
    expect(source).toContain("import.meta.env.DEV ? [() => import('./demo/feature.js')] : []");
    expect(source).not.toContain("from './demo/feature.js'");
  });

  it('renders different output for a different feature set', () => {
    expect(renderRegistry([{ id: 'a', dev: false }])).not.toBe(renderRegistry([]));
  });

  /** @type {[string, Record<string, string>, string[], string][]} */
  const failing = [
    [
      'id differs from the folder',
      { one: `{ id: 'two' }` },
      [],
      'must equal the folder name "one"',
    ],
    ['invalid manifest', { one: `{ id: 'one', bogus: 1 }` }, [], 'unknown key "bogus"'],
    ['missing default export', { one: 'null' }, [], 'src/features/one/feature.js'],
    [
      'duplicate route ids',
      {
        a: `{ id: 'a', routes: [${route('x', '/a')}] }`,
        b: `{ id: 'b', routes: [${route('x', '/b')}] }`,
      },
      [],
      'duplicate route id "x" (a, b)',
    ],
    [
      'duplicate route paths, any case',
      {
        a: `{ id: 'a', routes: [${route('x', '/Q')}] }`,
        b: `{ id: 'b', routes: [${route('y', '/q')}] }`,
      },
      [],
      'duplicate route path (case-insensitive) "/q"',
    ],
    [
      'ambiguous route paths',
      {
        a: `{ id: 'a', routes: [${route('x', '/p/:a')}] }`,
        b: `{ id: 'b', routes: [${route('y', '/p/:b')}] }`,
      },
      [],
      'ambiguous route paths',
    ],
    [
      'duplicate shortcut chords',
      {
        a: `{ id: 'a', shortcuts: [{ id: 's1', chord: 'G I' }] }`,
        b: `{ id: 'b', shortcuts: [{ id: 's2', chord: 'g i' }] }`,
      },
      [],
      'shortcut chord conflict',
    ],
    [
      'duplicate i18n namespace',
      { a: `{ id: 'a', i18n: ['kb'] }`, b: `{ id: 'b', i18n: ['kb'] }` },
      ['kb'],
      'duplicate i18n namespace "kb" (a, b)',
    ],
    [
      'declared namespace without en file',
      { a: `{ id: 'a', i18n: ['kb'] }` },
      [],
      'has no locales/en/kb.json',
    ],
  ];
  it.each(failing)('fails the build on %s', async (_n, features, locales, message) => {
    const { errors } = await buildRegistry(fixture(features, locales));
    expect(errors.join('\n')).toContain(message);
  });
});

describe('npm run check:registry (the script itself)', () => {
  it('passes on the real tree', () => {
    const r = spawnSync(process.execPath, [SCRIPT, '--check'], { cwd: ROOT, encoding: 'utf8' });
    expect(r.status).toBe(0);
  });

  it('passes on a valid fixture and writes nothing', () => {
    const root = fixture({ a: `{ id: 'a', i18n: ['kb'] }` }, ['kb']);
    expect(run(['--check'], root).status).toBe(0);
    expect(fs.existsSync(path.join(root, 'src/features/index.generated.js'))).toBe(false);
  });

  it.each([
    [
      'duplicate route paths',
      {
        a: `{ id: 'a', routes: [${route('x', '/p')}] }`,
        b: `{ id: 'b', routes: [${route('y', '/p')}] }`,
      },
      'duplicate route path',
    ],
    [
      'duplicate feature ids via prefix',
      { a1: `{ id: 'a1' }`, 'a-1': `{ id: 'a-1' }` },
      'duplicate reducer state prefix',
    ],
    ['an invalid manifest', { a: `{ id: 'a', nope: 1 }` }, 'unknown key "nope"'],
  ])('exits non-zero on %s', (_n, features, message) => {
    const r = run(['--check'], fixture(features));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(message);
  });

  it('the write mode refuses to write an index when validation fails', () => {
    const root = fixture({ a: `{ id: 'a', nope: 1 }` });
    expect(run([], root).status).toBe(1);
    expect(fs.existsSync(path.join(root, 'src/features/index.generated.js'))).toBe(false);
  });
});

describe('eslint cross-feature rule with the registry files', () => {
  it('still blocks one feature importing another, including _example', async () => {
    const eslint = new ESLint({ cwd: ROOT });
    const code = "import x from '@/features/home/thing.js';\nexport default x;\n";
    const [res] = await eslint.lintText(code, {
      filePath: path.join(ROOT, 'src/features/_example/x.js'),
    });
    expect(res.messages.map((m) => m.ruleId)).toContain('no-restricted-imports');
    const [res2] = await eslint.lintText(
      "import x from '@/features/_example/feature.js';\nexport default x;\n",
      { filePath: path.join(ROOT, 'src/features/home/x.js') },
    );
    expect(res2.messages.map((m) => m.ruleId)).toContain('no-restricted-imports');
  });
});
