import { describe, expect, it, vi } from 'vitest';
import { bindTheme, normalizeDensity, normalizeTheme, resolveTheme } from './theme.js';

describe('normalizeTheme / resolveTheme', () => {
  it('maps unknown values and auto to system', () => {
    expect(normalizeTheme(null)).toBe('system');
    expect(normalizeTheme('auto')).toBe('system');
    expect(normalizeTheme('purple')).toBe('system');
    expect(normalizeTheme('dark')).toBe('dark');
    expect(normalizeTheme('high-contrast')).toBe('high-contrast');
  });

  it('explicit themes ignore the OS', () => {
    expect(resolveTheme('light', { dark: true, more: true })).toBe('light');
    expect(resolveTheme('dark', {})).toBe('dark');
  });

  it('system follows prefers-color-scheme, and contrast or forced colours win', () => {
    expect(resolveTheme('system', {})).toBe('light');
    expect(resolveTheme('system', { dark: true })).toBe('dark');
    expect(resolveTheme('system', { dark: true, more: true })).toBe('high-contrast');
    expect(resolveTheme('system', { forced: true })).toBe('high-contrast');
  });
});

/** @param {Record<string, boolean>} state */
const fakeEnv = (state) => {
  /** @type {Record<string, Set<() => void>>} */
  const subs = {};
  return {
    env: /** @type {any} */ ({
      matchMedia: (/** @type {string} */ q) => ({
        get matches() {
          return Boolean(state[q]);
        },
        addEventListener: (/** @type {string} */ _e, /** @type {() => void} */ fn) =>
          (subs[q] ??= new Set()).add(fn),
        removeEventListener: (/** @type {string} */ _e, /** @type {() => void} */ fn) =>
          subs[q]?.delete(fn),
      }),
    }),
    flip(/** @type {string} */ q, /** @type {boolean} */ v) {
      state[q] = v;
      subs[q]?.forEach((fn) => fn());
    },
    count: () => Object.values(subs).reduce((n, s) => n + s.size, 0),
  };
};

describe('bindTheme', () => {
  const DARK = '(prefers-color-scheme: dark)';

  it('sets data-theme and follows the OS live only for system', () => {
    const f = fakeEnv({});
    const root = document.createElement('div');
    const b = bindTheme(root, null, f.env);
    expect(root.dataset.theme).toBe('light');
    f.flip(DARK, true);
    expect(root.dataset.theme).toBe('dark');
    b.set('light');
    f.flip(DARK, false);
    f.flip(DARK, true);
    expect(root.dataset.theme).toBe('light');
    b.set('system');
    expect(root.dataset.theme).toBe('dark');
  });

  it('dispose removes every listener', () => {
    const f = fakeEnv({});
    const b = bindTheme(document.createElement('div'), 'system', f.env);
    expect(f.count()).toBe(3);
    b.dispose();
    expect(f.count()).toBe(0);
  });

  it('works without matchMedia (jsdom, old engines)', () => {
    const root = document.createElement('div');
    const spy = vi.fn();
    expect(() => bindTheme(root, 'system', /** @type {any} */ ({})).dispose()).not.toThrow(spy);
    expect(root.dataset.theme).toBe('light');
  });
});

describe('normalizeDensity', () => {
  it('defaults to compact', () => {
    expect(normalizeDensity(null)).toBe('compact');
    expect(normalizeDensity('comfortable')).toBe('comfortable');
    expect(normalizeDensity('x')).toBe('compact');
  });
});
