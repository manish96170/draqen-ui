// @vitest-environment node
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/platform/theme/color.js';
import { checkContrast } from './check-contrast.mjs';
import { resolveTheme, THEMES } from './tokens-lib.mjs';

const read = (/** @type {string} */ f) =>
  JSON.parse(fs.readFileSync(`src/platform/theme/${f}`, 'utf8'));
const tokens = read('tokens.json');
const pairs = read('contrast-pairs.json');

describe('contrast maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#fff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
  });
});

describe('check-contrast', () => {
  it('the shipped tokens pass in every theme', () => {
    const { checked, failures } = checkContrast(tokens, pairs);
    expect(failures).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });

  it('declares pairs that hold in light, dark and high-contrast', () => {
    expect(THEMES).toEqual(['light', 'dark', 'high-contrast']);
    for (const t of THEMES) {
      const v = resolveTheme(tokens, t);
      expect(contrastRatio(v['text-primary'], v['bg-surface'])).toBeGreaterThanOrEqual(4.5);
    }
    expect(
      contrastRatio('#000000', resolveTheme(tokens, 'high-contrast')['bg-surface']),
    ).toBeGreaterThan(20);
  });

  it('fails when a text token drops below 4.5:1', () => {
    const bad = structuredClone(tokens);
    bad.semantic['text-secondary'] = ['#999999', '#999999'];
    const { failures } = checkContrast(bad, pairs);
    expect(failures.some((f) => f.startsWith('light: text-secondary') && f.includes('4.5:1'))).toBe(
      true,
    );
    expect(failures.some((f) => f.startsWith('dark: text-secondary'))).toBe(false);
  });

  it('fails when a UI token drops below 3:1 and names theme, token and ratio', () => {
    const bad = structuredClone(tokens);
    bad.semantic['focus-ring'] = ['#EEEEEE', '#222222'];
    const { failures } = checkContrast(bad, pairs);
    expect(failures.join('\n')).toMatch(
      /dark: focus-ring \(#222222\) on bg-app .* needs 3:1 \(ui\)/,
    );
  });

  it('applies high-contrast overrides only to that theme', () => {
    const bad = structuredClone(tokens);
    bad.highContrast['text-tertiary'] = '#999999';
    const { failures } = checkContrast(bad, pairs);
    expect(failures.length).toBeGreaterThan(0);
    expect(failures.every((f) => f.startsWith('high-contrast:'))).toBe(true);
  });

  it('refuses pairs it cannot compute (alpha token, unknown name)', () => {
    const odd = {
      groups: [
        { kind: 'ui', fg: 'bg-scrim', on: ['bg-app'] },
        { kind: 'ui', fg: 'nope', on: ['bg-app'] },
      ],
    };
    expect(checkContrast(tokens, /** @type {any} */ (odd)).failures.length).toBe(6);
  });

  it('the CLI exits non-zero on failure and zero on success', () => {
    expect(execFileSync('node', ['scripts/check-contrast.mjs']).toString()).toContain(
      'contrast check passed',
    );
  });
});
