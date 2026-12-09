import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { afterEach, describe, expect, it } from 'vitest';
import { buildRegistry, featureFolders, renderRegistry } from './gen-feature-registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** @type {string[]} */
const dirs = [];

/** Writes fixtures under the git-ignored tmp/ (Vite only loads files inside the repo): src/features/<folder>/feature.js fixtures; each body is the manifest object literal. */
/** @param {Record<string, string>} features */
function fixture(features) {
  fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
  const dir = fs.mkdtempSync(path.join(ROOT, 'tmp', 'registry-'));
  dirs.push(dir);
  for (const [folder, body] of Object.entries(features)) {
    fs.mkdirSync(path.join(dir, folder));
    fs.writeFileSync(path.join(dir, folder, 'feature.js'), `export default ${body};\n`);
  }
  return dir;
}
/** @param {string} id @param {string} p */
const route = (id, p) => `{ id: '${id}', path: '${p}', chunk: () => Promise.resolve({}) }`;
afterEach(() => {
  dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
  fs.rmSync(path.join(ROOT, 'tmp'), { recursive: true, force: true });
});

describe('registry generation', () => {
  it('the committed index.generated.js matches the sources (run npm run gen:registry)', async () => {
    const { source, errors } = await buildRegistry();
    expect(errors).toEqual([]);
    expect(fs.readFileSync(path.join(ROOT, 'src/features/index.generated.js'), 'utf8')).toBe(
      source,
    );
  });

  it('is deterministic and sorted by id regardless of discovery order', async () => {
    const a = fixture({ zed: `{ id: 'zed' }`, alpha: `{ id: 'alpha' }`, mid: `{ id: 'mid' }` });
    const [one, two] = [await buildRegistry(a), await buildRegistry(a)];
    expect(one.errors).toEqual([]);
    expect(one.source).toBe(two.source);
    expect(featureFolders(a)).toEqual(['alpha', 'mid', 'zed']);
    expect(one.source.startsWith('// generated: do not edit')).toBe(true);
    expect(one.source).toContain('export const features = [f_alpha, f_mid, f_zed];');
  });

  it('excludes dev features from `features` and lists them as dev-only loaders', async () => {
    const dir = fixture({ real: `{ id: 'real' }`, demo: `{ id: 'demo', dev: true }` });
    const { source } = await buildRegistry(dir);
    expect(source).toContain('export const features = [f_real];');
    expect(source).toContain("import.meta.env.DEV ? [() => import('./demo/feature.js')] : []");
    expect(source).not.toContain("from './demo/feature.js'");
  });

  it('detects drift: a changed feature set renders different output', () => {
    expect(renderRegistry([{ id: 'a', dev: false }])).not.toBe(renderRegistry([]));
  });

  /** @type {[string, Record<string, string>, string][]} */
  const failing = [
    ['id differs from the folder', { one: `{ id: 'two' }` }, 'must equal the folder name "one"'],
    ['invalid manifest', { one: `{ id: 'one', bogus: 1 }` }, 'unknown key "bogus"'],
    ['missing default export', { one: 'null' }, 'src/features/one/feature.js'],
    [
      'duplicate route ids',
      {
        a: `{ id: 'a', routes: [${route('x', '/a')}] }`,
        b: `{ id: 'b', routes: [${route('x', '/b')}] }`,
      },
      'duplicate route id "x" (a, b)',
    ],
    [
      'duplicate route paths',
      {
        a: `{ id: 'a', routes: [${route('x', '/p')}] }`,
        b: `{ id: 'b', routes: [${route('y', '/p')}] }`,
      },
      'duplicate route path "/p"',
    ],
    [
      'ambiguous route paths',
      {
        a: `{ id: 'a', routes: [${route('x', '/p/:a')}] }`,
        b: `{ id: 'b', routes: [${route('y', '/p/:b')}] }`,
      },
      'ambiguous route paths',
    ],
  ];
  it.each(failing)('fails the build on %s', async (_n, features, message) => {
    const { errors } = await buildRegistry(fixture(features));
    expect(errors.join('\n')).toContain(message);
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
      {
        filePath: path.join(ROOT, 'src/features/home/x.js'),
      },
    );
    expect(res2.messages.map((m) => m.ruleId)).toContain('no-restricted-imports');
  });
});
