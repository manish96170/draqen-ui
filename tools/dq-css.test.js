// @vitest-environment node
import postcss from 'postcss';
import { transformWithEsbuild } from 'vite';
import { describe, expect, it } from 'vitest';
import { buildVariants, lightSelector } from './dq-css.mjs';

const SRC = `
:host { all: initial; display: block; }
:host([mode='fullscreen']) { position: fixed; }
.dq-root { color: red; }
.dq-btn, button:hover { color: blue; padding: 0 }
@media (min-width: 640px) { .dq-btn { color: green } }
@keyframes dq-spin { from { opacity: 0 } to { opacity: 1 } }
@font-face { font-family: x; src: local(x) }
`;

/** @param {string} css */
const decls = (css) => {
  /** @type {{ prop: string, important: boolean, inKeyframes: boolean }[]} */
  const out = [];
  postcss.parse(css).walkDecls((d) => {
    /** @type {any} */
    let p = d.parent;
    let inKf = false;
    while (p) {
      if (p.type === 'atrule' && /keyframes|font-face/.test(/** @type {any} */ (p).name))
        inKf = true;
      p = p.parent;
    }
    out.push({ prop: d.prop, important: d.important === true, inKeyframes: inKf });
  });
  return out;
};

describe('dq-css variants', () => {
  it('keeps the shadow variant as written', async () => {
    expect((await buildVariants(SRC, 'a.css')).shadow).toBe(SRC);
  });

  it('light variants prefix selectors, rewrite :host and mark every declaration !important', async () => {
    const { layered, plain } = await buildVariants(SRC, 'a.css');
    for (const css of [layered, plain]) {
      expect(css).toContain('draqen-app {');
      expect(css).toContain("draqen-app[mode='fullscreen']");
      expect(css).toContain('.dq-root {');
      expect(css).toContain('.dq-root .dq-btn');
      expect(css).toContain('.dq-root button:hover');
      expect(css).not.toContain(':host');
      for (const d of decls(css)) expect(d.important || d.inKeyframes).toBe(true);
      for (const d of decls(css).filter((x) => x.inKeyframes)) expect(d.important).toBe(false);
    }
  });

  it('wraps only the layered variant in @layer', async () => {
    const { layered, plain } = await buildVariants(SRC, 'a.css');
    expect(layered.trimStart().startsWith('@layer dq {')).toBe(true);
    expect(plain).not.toContain('@layer');
  });

  it('survives minification: the last declaration of every rule keeps !important', async () => {
    const { layered } = await buildVariants(SRC, 'a.css');
    const min = (await transformWithEsbuild(layered, 'a.css', { loader: 'css', minify: true }))
      .code;
    expect(min).toContain('padding:0!important}');
    expect(min).toContain('@layer dq{');
  });

  it('maps selectors', () => {
    expect(lightSelector(':host')).toBe('draqen-app');
    expect(lightSelector('.dq-root *')).toBe('.dq-root *');
    expect(lightSelector('.dq-btn')).toBe('.dq-root .dq-btn');
    expect(lightSelector('.dq-rootish')).toBe('.dq-root .dq-rootish');
  });
});
