// @vitest-environment node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dqCss } from '../tools/vite-plugin-dq-css.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = path.join(ROOT, 'tmp', 'bundle-test');
const MARKER = 'example.nav'; // a string only the _example feature contains

/** Bundles a tiny entry that imports the generated registry and returns all emitted code. @param {boolean} dev */
async function bundle(dev) {
  const result = await build({
    root: ROOT,
    configFile: false,
    // features lazy-load pages that import ui-kit components, whose styles use the `?dq` suffix
    plugins: [dqCss()],
    logLevel: 'silent',
    resolve: { alias: { '@': path.join(ROOT, 'src') } },
    define: { 'import.meta.env.DEV': String(dev) },
    esbuild: { jsx: 'automatic' },
    build: {
      write: false,
      minify: false,
      lib: { entry: path.join(TMP, 'entry.js'), formats: ['es'], fileName: 'out' },
    },
  });
  const outputs = [result].flat().flatMap((r) => ('output' in r ? r.output : []));
  return outputs.map((o) => ('code' in o ? o.code : '')).join('\n');
}

// each test runs a full Vite build that now includes the kit, so CI runners need more than the 5 s default
const BUILD_TIMEOUT = 60_000;

describe('the _example feature in bundles', { timeout: BUILD_TIMEOUT }, () => {
  beforeAll(() => {
    spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'gen-feature-registry.mjs')], {
      stdio: 'inherit',
    });
    fs.mkdirSync(TMP, { recursive: true });
    fs.writeFileSync(
      path.join(TMP, 'entry.js'),
      "export * from '@/features/index.generated.js';\n",
    );
  });
  afterAll(() => fs.rmSync(TMP, { recursive: true, force: true }));

  it('is absent from a production bundle (DEV=false)', async () => {
    const code = await bundle(false);
    expect(code).toContain('devFeatureLoaders');
    expect(code).not.toContain(MARKER);
  });

  it('is present with DEV=true (positive control)', async () => {
    expect(await bundle(true)).toContain(MARKER);
  });
});
