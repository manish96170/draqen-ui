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

  it('rewrites :host(...) with trailing selectors without greediness', () => {
    expect(lightSelector(':host(.a) .b:not(.c)')).toBe('draqen-app.a .dq-root .b:not(.c)');
    expect(lightSelector(':host(.a):hover')).toBe('draqen-app.a:hover');
    expect(lightSelector(':host([x=")"]) .b')).toBe('draqen-app[x=")"] .dq-root .b');
    expect(lightSelector(':host(.a, .b)')).toBe('draqen-app:is(.a, .b)');
    expect(lightSelector(':host > .dq-root')).toBe('draqen-app > .dq-root');
    expect(lightSelector(':host .dq-root .x')).toBe('draqen-app .dq-root .x');
    expect(lightSelector(':host::before')).toBe('draqen-app::before');
  });

  it('maps selectors', () => {
    expect(lightSelector(':host')).toBe('draqen-app');
    expect(lightSelector('.dq-root *')).toBe('.dq-root *');
    expect(lightSelector('.dq-btn')).toBe('.dq-root .dq-btn');
    expect(lightSelector('.dq-rootish')).toBe('.dq-root .dq-rootish');
  });
});

describe('build-time guard: unsupported constructs fail the build instead of emitting broken CSS', () => {
  const bad = [
    ['@import', "@import url('x.css'); .a { color: red }"],
    ['@layer', '@layer base { .a { color: red } }'],
    ['@scope', '@scope (.a) { .b { color: red } }'],
    ['@namespace', '@namespace svg url(http://www.w3.org/2000/svg); .a { color: red }'],
    ['nested rule', '.a { color: red; .b { color: blue } }'],
    ['nested &', '.a { &:hover { color: blue } }'],
    ['nested inside @media', '.a { @media (min-width: 1px) { .b { color: blue } } }'],
    ['& in selector', '.a &:hover { color: blue }'],
    [':host-context', ':host-context(.dark) .a { color: red }'],
    ['::slotted', '::slotted(span) { color: red }'],
    ['html selector', 'html { font-size: 10px }'],
    ['body selector', 'body .a { color: red }'],
    [':root selector', ':root { --x: 1 }'],
    [':host not first', '.a :host { color: red }'],
    ['two :host', ':host :host { color: red }'],
    ['unbalanced :host(', ':host(.a { color: red }'],
  ];
  it.each(bad)('rejects %s in both light variants', async (_name, css) => {
    await expect(buildVariants(css, 'bad.css')).rejects.toThrow();
  });

  it('@page keeps plain declarations and is never prefixed', async () => {
    const { layered } = await buildVariants(
      '@page { margin: 1cm; @top-left { content: "x" } }',
      'a.css',
    );
    expect(layered).toContain('margin: 1cm');
    expect(layered).not.toContain('!important');
    expect(layered).not.toContain('.dq-root');
  });

  it('every stylesheet in src builds into both light variants without a guard error', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    /** @param {string} dir @returns {string[]} */
    const walk = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : e.name.endsWith('.css') ? [p] : [];
      });
    const files = walk('src');
    expect(files.length).toBeGreaterThan(1);
    for (const f of files) await buildVariants(fs.readFileSync(f, 'utf8'), f);
  });
});
