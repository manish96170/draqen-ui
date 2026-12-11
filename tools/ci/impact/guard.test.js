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

  // dev/ is a manual dev-server demo (`vite --mode dev` opens dev/host-demo.html). No test loads it and it is not
  // scanned (SCANNED); a change to dev/ is FULL. This holds only while dev/ reaches platform code solely through
  // src/main.js, which is FULL by rule. If dev/ grows its own imports or a test starts using it, scan it instead.
  it('dev/ stays an untested demo that only reaches src through src/main.js', () => {
    const dev = files.filter((f) => f.startsWith('dev/') && /\.(m?jsx?|html)$/.test(f));
    expect(dev.length).toBeGreaterThan(0);
    const imp = /(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]|src=["']([^"']+)["']/g;
    for (const f of dev) {
      for (const m of readFileSync(f, 'utf8').matchAll(imp)) {
        const spec = m[1] ?? m[2];
        if (/^(https?:)?\/\//.test(spec) || !/src\//.test(spec)) continue;
        expect(spec, `${f} imports ${spec}: scan dev/ in rules.mjs SCANNED`).toMatch(
          /^\/src\/main\.js$/,
        );
      }
    }
    const users = files
      .filter((f) => isTest(f) || f.startsWith('e2e/'))
      .filter(
        (f) => /\bdev\/|host-demo/.test(readFileSync(f, 'utf8')) && !f.startsWith('tools/ci/'),
      );
    expect(users, 'a test uses dev/: add dev/ to SCANNED').toEqual([]);
  });
});
