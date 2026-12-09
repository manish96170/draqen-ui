// @vitest-environment node
import fs from 'node:fs';
import zlib from 'node:zlib';
import { transformWithEsbuild } from 'vite';
import { describe, expect, it } from 'vitest';
import { buildVariants } from '../../../tools/dq-css.mjs';
import { render } from '../../../scripts/gen-tokens.mjs';

const css = fs.readFileSync('src/platform/theme/tokens.css', 'utf8');
const tokens = JSON.parse(fs.readFileSync('src/platform/theme/tokens.json', 'utf8'));
const gz = (/** @type {string} */ s) => zlib.gzipSync(s, { level: 9 }).length;
const minify = async (/** @type {string} */ s) =>
  (await transformWithEsbuild(s, 'tokens.css', { loader: 'css', minify: true })).code;

describe('tokens.css', () => {
  it('is up to date with tokens.json (run `npm run gen:tokens`)', async () => {
    expect(css).toBe(await render());
  });

  it('defines every theme, both densities and the user-preference queries', () => {
    for (const s of [
      "[data-theme='dark']",
      "[data-theme='high-contrast']",
      "[data-density='comfortable']",
    ])
      expect(css).toContain(s);
    for (const q of [
      '(pointer: coarse)',
      '(prefers-reduced-motion: reduce)',
      '(forced-colors: active)',
    ])
      expect(css).toContain(q);
  });

  it('only declares --dq-* custom properties (plus color-scheme)', () => {
    const props = [...css.matchAll(/^\s+([\w-]+):/gm)].map((m) => m[1]);
    for (const p of props) expect(p === 'color-scheme' || p.startsWith('--dq-')).toBe(true);
  });

  it('uses rem for text and has no px font size', () => {
    expect(css).toMatch(/--dq-text-sm: calc\(0\.8125rem \* var\(--dq-font-scale\)\)/);
    expect(css).not.toMatch(/--dq-(text|leading)-[\w-]+: [\d.]+px/);
  });

  it('keeps the 44px touch target on coarse pointers and the 2px focus ring', () => {
    expect(css).toMatch(/@media \(pointer: coarse\)[\s\S]*--dq-hit-min: 44px/);
    expect(css).toContain('--dq-focus-width: 2px');
  });

  it('control height can never drop below the hit target', () => {
    expect(css).toContain('--dq-control-h: max(var(--dq-control-h-base), var(--dq-hit-min))');
  });

  it('every semantic token has a light and a dark value, and is generated', () => {
    for (const [name, pair] of Object.entries(tokens.semantic)) {
      expect(/** @type {string[]} */ (pair)).toHaveLength(2);
      expect(css).toContain(`--dq-${name}:`);
    }
  });

  it('theme CSS stays small: under 6 KB gzip (source and both light variants, minified)', async () => {
    expect(gz(await minify(css))).toBeLessThan(6 * 1024);
    const v = await buildVariants(css, 'tokens.css');
    for (const variant of [v.layered, v.plain])
      expect(gz(await minify(variant))).toBeLessThan(6 * 1024);
  });

  it('builds into the light variants (every declaration !important, prefixed, layered)', async () => {
    const { layered } = await buildVariants(css, 'tokens.css');
    expect(layered).toContain('@layer dq {');
    expect(layered).toMatch(/--dq-bg-app: var\(--dq-neutral-1\) !important/);
    expect(layered).not.toMatch(/--dq-[\w-]+: [^;!]+;/);
  });
});
