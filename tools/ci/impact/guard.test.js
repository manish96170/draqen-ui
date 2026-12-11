// @ts-check
// Guard: a test that reads repository files by path is invisible to the import graph. Every such test must be selected
// by a PATH_TESTS mapping or be listed in FS_ALLOWLIST with a reason; otherwise selection could skip it.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FS_ALLOWLIST, PATH_TESTS, isTest } from './rules.mjs';

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const READS_FILES =
  /\b(readFileSync|readdirSync|readFile|readdir|globSync|existsSync|statSync)\b|import\.meta\.glob|\?raw\b/;
const scanners = files
  .filter(
    (f) => isTest(f) && /^(src|scripts|tools|eslint-rules)\//.test(f) && !f.startsWith('tools/ci/'),
  )
  .filter((f) => READS_FILES.test(readFileSync(f, 'utf8')));
const mapped = new Set(PATH_TESTS.flatMap(([, tests]) => tests));

describe('path-scanning tests are covered', () => {
  it('finds the known scanners (the heuristic is alive)', () => {
    expect(scanners).toContain('src/platform/shell/check-css.test.js');
    expect(scanners).toContain('scripts/schema-snapshot.test.js');
  });

  it.each(scanners)('%s is mapped or allowlisted', (file) => {
    expect(
      mapped.has(file) || file in FS_ALLOWLIST,
      `${file} reads files by path: map the files it reads to it in PATH_TESTS, or add it to FS_ALLOWLIST with a reason (tools/ci/impact/rules.mjs)`,
    ).toBe(true);
  });

  it('has no stale entries', () => {
    for (const t of mapped) expect(files, `PATH_TESTS names a missing test ${t}`).toContain(t);
    for (const t of Object.keys(FS_ALLOWLIST))
      expect(files, `FS_ALLOWLIST names a missing test ${t}`).toContain(t);
  });
});
