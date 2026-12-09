import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** @param {string} dir @returns {string[]} */
const cssFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return cssFiles(p);
    return e.name.endsWith('.css') ? [p] : [];
  });

const files = cssFiles('src');
// host.css owns the host element (fullscreen/standalone placement); everything else never positions.
const POSITIONING = /(^|[;{\s])(position|top|left|right|bottom|inset(-[a-z]+)*)\s*:/m;

describe('component CSS rules (ADR-016)', () => {
  it('finds the shell stylesheets', () => {
    expect(files.some((f) => f.endsWith('shell.css'))).toBe(true);
  });

  it.each(files.filter((f) => !f.endsWith('host.css')))(
    '%s never sets position/top/left/right/bottom/inset (React Aria positions with inline styles)',
    (file) => {
      const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css).not.toMatch(POSITIONING);
    },
  );

  it.each(files)(
    '%s avoids @property, :host-context and container-type on the layer root',
    (file) => {
      const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css).not.toMatch(/@property/);
      expect(css).not.toMatch(/:host-context/);
      expect(css).not.toMatch(/\.dq-layer-root[^{]*\{[^}]*container(-type)?\s*:/);
    },
  );

  it('every .dq-btn rule declares the full reset set (a host `button { all: unset }` wipes the rest)', () => {
    const css = fs.readFileSync('src/platform/shell/shell.css', 'utf8');
    const block = /\n\.dq-btn \{([^}]*)\}/.exec(css)?.[1] ?? '';
    for (const prop of [
      'display',
      'margin',
      'padding',
      'border',
      'background',
      'color',
      'font-family',
      'font-size',
      'line-height',
      'cursor',
    ])
      expect(block).toMatch(new RegExp(`\\b${prop}\\s*:`));
  });
});
