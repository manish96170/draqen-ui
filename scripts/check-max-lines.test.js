// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { countLines, findViolations, limitFor } from './check-max-lines.mjs';

describe('limitFor', () => {
  it.each([
    ['src/platform/a.js', 150],
    ['src/features/home/Home.jsx', 150],
    ['src/platform/shell/use-nav-drawer.js', 100],
    ['src/platform/shell/useThing.js', 100],
    ['src/ui-kit/Button.jsx', 200],
    ['src/ui-kit/ime/use-ime-safe-enter.js', 200],
    ['src/platform/a.test.js', 300],
    ['src/platform/a.testkit.jsx', 300],
    ['src/features/home/Home.stories.jsx', 300],
    ['e2e/tests/a.spec.js', 300],
    ['scripts/a.mjs', 300],
    ['tools/a.mjs', 300],
    ['vite.config.js', 300],
  ])('%s -> %i', (file, max) => {
    expect(limitFor(file)).toBe(max);
  });
});

describe('countLines', () => {
  it('skips blank lines and comment-only lines, counts code lines', () => {
    const code = `// a\n\n/** doc\n * more\n */\nconst a = 1; // trailing\n\nconst b = [\n  1,\n];\n`;
    expect(countLines(code)).toBe(4);
  });
  it('counts JSX text and template literals line by line', () => {
    expect(countLines('const a = (\n  <p>\n    hi\n  </p>\n);\nconst t = `a\n\nb`;\n')).toBe(8);
  });
});

describe('findViolations', () => {
  it('flags a file over its limit and passes one at the limit', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dq-maxlines-'));
    try {
      fs.mkdirSync(path.join(dir, 'src/platform'), { recursive: true });
      const lines = (/** @type {number} */ n) =>
        Array.from({ length: n }, (_, i) => `f(${i});`).join('\n');
      fs.writeFileSync(path.join(dir, 'src/platform/ok.js'), lines(150));
      fs.writeFileSync(path.join(dir, 'src/platform/big.js'), lines(151));
      fs.writeFileSync(path.join(dir, 'src/platform/useBig.js'), lines(101));
      expect(findViolations(dir).sort()).toEqual([
        'src/platform/big.js: 151 lines, limit 150',
        'src/platform/useBig.js: 101 lines, limit 100',
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes for the repository', () => {
    expect(execFileSync('node', ['scripts/check-max-lines.mjs']).toString()).toContain(
      'max-lines ok',
    );
  });
});
