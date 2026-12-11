// @ts-check
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { main } from './impact.mjs';

describe('cli', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'impact-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const git = (/** @type {string[]} */ ...a) =>
    execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });

  it('computes a plan from a real git range, and falls back to FULL on a bad base', () => {
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'ci@example.invalid');
    git('config', 'user.name', 'ci');
    mkdirSync(path.join(dir, 'src/platform/dnd'), { recursive: true });
    writeFileSync(path.join(dir, 'src/platform/dnd/util.js'), '');
    writeFileSync(path.join(dir, 'src/platform/dnd/util.test.js'), '');
    git('add', '.');
    git('commit', '-q', '-m', 'init');
    const base = git('rev-parse', 'HEAD').trim();
    writeFileSync(path.join(dir, 'src/platform/dnd/util.js'), 'export {};');
    git('commit', '-qam', 'feat: change');
    const cwd = process.cwd();
    const out = path.join(dir, 'out.txt');
    const plan = path.join(dir, 'plan.json');
    try {
      process.chdir(dir);
      main([
        '--event',
        'pull_request',
        '--base',
        base,
        '--head',
        'HEAD',
        '--mode',
        'select',
        '--output',
        out,
        '--summary',
        path.join(dir, 'sum.md'),
        '--plan',
        plan,
      ]);
      const o = readFileSync(out, 'utf8');
      expect(o).toContain('full=false');
      expect(o).toContain('unit_scope=src/platform/dnd/util.test.js');
      expect(JSON.parse(readFileSync(plan, 'utf8')).files).toEqual(['src/platform/dnd/util.js']);
      expect(readFileSync(path.join(dir, 'sum.md'), 'utf8')).toContain(
        'Computed plan: selective run',
      );
      writeFileSync(out, '');
      main([
        '--event',
        'pull_request',
        '--base',
        'deadbeef',
        '--mode',
        'select',
        '--output',
        out,
        '--summary',
        path.join(dir, 'sum.md'),
      ]);
      expect(readFileSync(out, 'utf8')).toMatch(/full=true[\s\S]*unit_scope=all/);
    } finally {
      process.chdir(cwd);
    }
  });

  it('the script is runnable', () => {
    const script = path.resolve('tools/ci/impact.mjs');
    const out = execFileSync(
      process.execPath,
      [script, '--event', 'push', '--summary', '/dev/null'],
      { encoding: 'utf8' },
    );
    expect(out).toContain("full: 'true'");
  });
});
