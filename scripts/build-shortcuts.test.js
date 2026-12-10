import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DOCS_END,
  DOCS_START,
  applyBlock,
  mergeShortcuts,
  renderJson,
  renderMarkdown,
} from './build-shortcuts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'build-shortcuts.mjs');
/** @param {string} id @param {string} chord @param {string} [scope] */
const feat = (id, chord, scope) => ({ id, shortcuts: [{ id: `${id}.go`, chord, scope }] });

describe('mergeShortcuts', () => {
  it('merges core and feature shortcuts, sorted, without conflicts', () => {
    const { rows, errors } = mergeShortcuts([feat('b', 'g b'), feat('a', 'c', 'list')]);
    expect(errors).toEqual([]);
    expect(rows.find((r) => r.id === 'app.command_menu')?.source).toBe('core');
    expect(rows.find((r) => r.id === 'a.go')).toMatchObject({ scope: 'list', source: 'a' });
    expect(rows.map((r) => r.scope)).toEqual([...rows.map((r) => r.scope)].sort());
  });
  it('reports a feature chord that equals a core chord', () => {
    const { errors } = mergeShortcuts([feat('x', 'g s')]);
    expect(
      errors.some((e) => e.includes('"g s"') && e.includes('nav.settings') && e.includes('x.go')),
    ).toBe(true);
  });
  it('reports a prefix clash with a core chord, but not across disjoint scopes', () => {
    expect(mergeShortcuts([feat('x', 'g s x')]).errors).not.toEqual([]);
    expect(mergeShortcuts([feat('x', '?', 'list')]).errors).not.toEqual([]);
    expect(mergeShortcuts([feat('x', 'e', 'board'), feat('y', 'e', 'list')]).errors).toEqual([]);
  });
  it('reports duplicate ids', () => {
    const { errors } = mergeShortcuts([
      { id: 'app', shortcuts: [{ id: 'app.shortcut_help', chord: 'z' }] },
    ]);
    expect(errors).toContain('duplicate shortcut id "app.shortcut_help"');
  });
  it('reports a malformed chord instead of throwing', () => {
    expect(mergeShortcuts([feat('x', 'Mod+')]).errors.length).toBeGreaterThan(0);
  });
});

describe('render', () => {
  const { rows } = mergeShortcuts([feat('a', 'c', 'list')]);
  it('renders a table per scope and valid json', () => {
    const md = renderMarkdown(rows);
    expect(md.startsWith(DOCS_START) && md.endsWith(DOCS_END)).toBe(true);
    expect(md).toContain('| `Mod+k` | `app.command_menu` | core |');
    expect(md).toContain('### Scope `list`');
    expect(JSON.parse(renderJson(rows)).shortcuts).toHaveLength(rows.length);
  });
  it('shows per-platform keys only where they differ', () => {
    const md = renderMarkdown([
      { id: 'q', scope: 'global', source: 's', keys: { mac: ['a'], win: ['b'], linux: ['b'] } },
    ]);
    expect(md).toContain('mac: `a`; win, linux: `b`');
  });
  it('appends, then replaces the block idempotently', () => {
    const block = renderMarkdown(rows);
    const once = applyBlock('# Doc\n\ntext\n', block);
    expect(once).toContain('text\n\n' + DOCS_START);
    expect(applyBlock(once, block)).toBe(once);
    expect(applyBlock(once, block.replace('core', 'CORE'))).toContain('CORE');
    expect(() => applyBlock(DOCS_END + DOCS_START, block)).toThrow();
  });
});

describe('cli', () => {
  /** @param {string[]} args */
  const run = (args) =>
    spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });
  it('--check passes on the repository', () => {
    const r = run(['--check']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('no conflicts');
  });
  it('--write-docs then --check --docs agree, a stale file fails', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sc-'));
    const f = path.join(dir, 'doc.md');
    fs.writeFileSync(f, '# Doc\n');
    expect(run(['--check', '--docs', f]).status).toBe(1);
    expect(run(['--write-docs', f]).status).toBe(0);
    expect(run(['--check', '--docs', f]).status).toBe(0);
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('core', 'stale'));
    expect(run(['--check', '--docs', f]).status).toBe(1);
    fs.rmSync(dir, { recursive: true });
  });
});
