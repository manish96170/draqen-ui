// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { cssFiles, findViolations } from './check-token-usage.mjs';

const v = (
  /** @type {string} */ css,
  /** @type {{ file: string, match: string }[]} */ allow = [],
) => findViolations(css, 'x.css', allow);

describe('check-token-usage', () => {
  it('accepts token-only CSS', () => {
    expect(
      v(`.a { color: var(--dq-text-primary); background: var(--dq-bg-surface); font-size: var(--dq-text-sm);
        border: var(--dq-border-width) solid var(--dq-border-default); outline: 2px solid var(--dq-focus-ring);
        color: currentColor; background: transparent; border-color: CanvasText; font-size: 1.2em; line-height: 1.4 }`),
    ).toEqual([]);
  });

  it.each([
    ['hex', '.a { color: #fff }'],
    ['8 digit hex', '.a { background: #ffffff80 }'],
    ['rgb()', '.a { background: rgb(0 0 0 / 40%) }'],
    ['hsl()', '.a { color: hsl(10 10% 10%) }'],
    ['oklch()', '.a { color: oklch(0.5 0.1 200) }'],
    ['color-mix', '.a { color: color-mix(in srgb, red, blue) }'],
    ['named colour', '.a { border: 1px solid red }'],
    ['named in shadow', '.a { box-shadow: 0 0 2px black }'],
    ['var fallback', '.a { color: var(--dq-x, #fff) }'],
    ['custom property', '.a { --brand-color: #123456 }'],
    ['font-size px', '.a { font-size: 14px }'],
    ['line-height px', '.a { line-height: 20px }'],
  ])('flags %s', (_n, css) => {
    expect(v(css)).toHaveLength(1);
  });

  it('does not flag words inside identifiers or non-colour properties', () => {
    expect(
      v('.a { font-family: Courier; content: "red"; animation-name: green-fade; width: 10px }'),
    ).toEqual([]);
  });

  it('honours the allowlist per file and value', () => {
    const css = '.a { color: #123456 }';
    expect(v(css, [{ file: 'x.css', match: '#123456' }])).toEqual([]);
    expect(v(css, [{ file: 'y.css', match: '#123456' }])).toHaveLength(1);
  });

  it('skips tokens.* files', () => {
    expect(cssFiles('src').some((f) => /tokens\./.test(f))).toBe(false);
  });

  it('passes for the repository', () => {
    expect(execFileSync('node', ['scripts/check-token-usage.mjs']).toString()).toContain(
      'token usage ok',
    );
  });
});
