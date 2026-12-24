// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { countMatching, lintFiles } from './lint-fixture.mjs';

describe('document.body ban', () => {
  const RULE = /document\.body portals/;
  it('fails in source and passes in tests, stories, e2e, scripts and tools', () => {
    const code = 'document.body.append(node);';
    const counts = countMatching(
      {
        'src/platform/a.js': code,
        'src/platform/a.test.js': code,
        'src/platform/a.stories.jsx': code,
        'e2e/a.js': code,
        'scripts/a.mjs': code,
        'tools/a.mjs': code,
        'vite.config.js': code,
      },
      RULE,
    );
    expect(counts).toEqual({
      'src/platform/a.js': 1,
      'src/platform/a.test.js': 0,
      'src/platform/a.stories.jsx': 0,
      'e2e/a.js': 0,
      'scripts/a.mjs': 0,
      'tools/a.mjs': 0,
      'vite.config.js': 0,
    });
  });
});

describe('cross-feature imports', () => {
  const RULE = /Cross-feature import|barrel only/;
  const files = {
    'src/features/home/a.js': 'import x from "@/features/cart/a.js"; export default x;',
    'src/features/home/b.js': 'import "../../features/cart/s.js";',
    'src/features/home/c.js': 'import x from "@/features/home/a.js"; export default x;',
    'src/features/home/d.js': 'import x from "@/platform/api/http.js"; export default x;',
    'src/features/home/e.js':
      'import x from "@/ui-kit/ime/use-ime-safe-enter.js"; export default x;',
    'src/features/home/f.js':
      'import x from "@/platform"; import y from "@/ui-kit"; export default [x, y];',
    'src/features/_example/g.js': 'import x from "@/features/home/thing.js"; export default x;',
    'src/app/h.js': 'import x from "@/features/cart/a.js"; export default x;',
  };
  it('blocks feature to feature and deep platform and ui-kit imports, allows the rest', () => {
    expect(countMatching(files, RULE)).toEqual({
      'src/features/home/a.js': 1,
      'src/features/home/b.js': 1,
      'src/features/home/c.js': 0,
      'src/features/home/d.js': 1,
      'src/features/home/e.js': 1,
      'src/features/home/f.js': 0,
      'src/features/_example/g.js': 1,
      'src/app/h.js': 0,
    });
  });
});

describe('max-params, function length and cognitive complexity', () => {
  it('report in source and respect the test override', () => {
    const body = Array.from({ length: 45 }, (_, i) => `  g(${i});`).join('\n');
    const code = `export function f(a, b, c, d, e) {\n${body}\n}\nexport function g() {}\n`;
    const out = lintFiles({ 'src/a.js': code, 'src/a.test.js': code });
    expect(out['src/a.js'].some((m) => /too many lines/.test(m))).toBe(true);
    expect(out['src/a.js'].some((m) => /parameters/.test(m))).toBe(true);
    expect(out['src/a.test.js'].some((m) => /too many lines/.test(m))).toBe(false);
    expect(out['src/a.test.js'].some((m) => /parameters/.test(m))).toBe(true);
  });
});

describe('assignment in a condition (former no-cond-assign)', () => {
  const RULE = /Assignment in a condition/;
  const bad = [
    'if (a = b) go();',
    'while (a = next()) go();',
    'do go(); while (a = b);',
    'x = (a = b) ? 1 : 2; y = a = b ? 1 : 2; z = (c = d ? 1 : 2);',
  ];
  const files = {
    'src/bad0.js': bad[0],
    'src/bad1.js': bad[1],
    'src/bad2.js': bad[2],
    'src/ok0.js': 'if ((a = b)) go();',
    'src/ok1.js': 'if (a === b) go();',
    'src/ok2.js': 'while ((a = next())) go();',
  };
  it('flags bare assignments only; parenthesised ones pass', () => {
    expect(countMatching(files, RULE)).toEqual({
      'src/bad0.js': 1,
      'src/bad1.js': 1,
      'src/bad2.js': 1,
      'src/ok0.js': 0,
      'src/ok1.js': 0,
      'src/ok2.js': 0,
    });
  });
});
