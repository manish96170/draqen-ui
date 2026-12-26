// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createMemoryPrefsAdapter } from './prefs-adapters.js';
import { bindPrefs, densityOf, themeOf } from './prefs-apply.js';
import { createPrefsClient } from './prefs-client.js';

const snap = (/** @type {any} */ effective, /** @type {any} */ sources = {}) => ({
  effective,
  sources,
});

describe('prefs applied to the app', () => {
  it('applies and clears motion, target and focus overrides immediately', async () => {
    const client = createPrefsClient(createMemoryPrefsAdapter(), { delay: 0 });
    await client.load();
    const root = document.createElement('div');
    bindPrefs({
      client,
      rootEl: root,
      theme: { set() {} },
      i18n: /** @type {any} */ ({ setFormat() {}, setLocale() {} }),
      host: () => ({ theme: null, density: null }),
    });
    const save = client.set({ reduce_motion: true, larger_targets: true, focus_ring: 'strong' });
    expect(root.getAttribute('data-motion')).toBe('reduce');
    expect(root.style.getPropertyValue('--dq-dur-layout')).toBe('1ms');
    expect(root.style.getPropertyValue('--dq-hit-min')).toBe('44px');
    expect(root.style.getPropertyValue('--dq-focus-width')).toBe('3px');
    await save;
    await client.set({ reduce_motion: false, larger_targets: false, focus_ring: 'default' });
    expect(root.getAttribute('data-motion')).toBe('system');
    expect(root.style.getPropertyValue('--dq-dur-layout')).toBe('');
    expect(root.style.getPropertyValue('--dq-hit-min')).toBe('');
    expect(root.style.getPropertyValue('--dq-focus-width')).toBe('2px');
  });
  it('the host attributes stay in charge until the user chose', () => {
    expect(
      themeOf(/** @type {any} */ (snap({ theme: 'system' }, { theme: 'default' })), 'dark'),
    ).toBe('dark');
    expect(themeOf(/** @type {any} */ (snap({ theme: 'light' }, { theme: 'user' })), 'dark')).toBe(
      'light',
    );
    expect(
      themeOf(
        /** @type {any} */ (snap({ theme: 'light', high_contrast: true }, { theme: 'user' })),
        null,
      ),
    ).toBe('high-contrast');
    expect(
      densityOf(
        /** @type {any} */ (snap({ density: 'compact' }, { density: 'default' })),
        'comfortable',
      ),
    ).toBe('comfortable');
  });

  it('applies theme, density, text size and language at once, and stops on dispose', async () => {
    const client = createPrefsClient(createMemoryPrefsAdapter(), { delay: 0 });
    await client.load();
    const root = document.createElement('div');
    const theme = { set: vi.fn() };
    const i18n = /** @type {any} */ ({ locale: 'en', setLocale: vi.fn(), setFormat: vi.fn() });
    const b = bindPrefs({
      client,
      rootEl: root,
      theme,
      i18n,
      host: () => ({ theme: null, density: null }),
    });
    await client.set({
      theme: 'dark',
      density: 'comfortable',
      font_size: 'large',
      ui_language: 'fr',
      timezone: 'Asia/Kolkata',
    });
    expect(theme.set).toHaveBeenLastCalledWith('dark');
    expect(root.getAttribute('data-density')).toBe('comfortable');
    expect(root.style.getPropertyValue('--dq-font-scale')).toBe('1.125');
    expect(i18n.setLocale).toHaveBeenCalledWith('fr');
    expect(i18n.setFormat).toHaveBeenCalledWith({
      timeZone: 'Asia/Kolkata',
      formatLocale: undefined,
    });
    b.dispose();
    const calls = theme.set.mock.calls.length;
    await client.set({ theme: 'light' });
    expect(theme.set.mock.calls.length).toBe(calls);
  });

  it('resetting the time zone and number format to inherited clears the formatter override', async () => {
    const client = createPrefsClient(createMemoryPrefsAdapter(), { delay: 0 });
    await client.load();
    const i18n = /** @type {any} */ ({ locale: 'en', setLocale: vi.fn(), setFormat: vi.fn() });
    bindPrefs({
      client,
      rootEl: document.createElement('div'),
      theme: { set() {} },
      i18n,
      host: () => ({ theme: null, density: null }),
    });
    await client.set({ timezone: 'Asia/Kolkata', number_format: 'de-DE' });
    await client.set({ timezone: null, number_format: null });
    expect(i18n.setFormat).toHaveBeenLastCalledWith({
      timeZone: undefined,
      formatLocale: undefined,
    });
  });

  it('the last language the user picked wins when an earlier switch is still loading (en -> fr -> en)', async () => {
    const client = createPrefsClient(createMemoryPrefsAdapter(), { delay: 0 });
    await client.load();
    /** @type {string[]} */
    const calls = [];
    const i18n = /** @type {any} */ ({
      locale: 'en',
      setLocale: (/** @type {string} */ l) => (calls.push(l), new Promise(() => {})),
      setFormat() {},
    });
    bindPrefs({
      client,
      rootEl: document.createElement('div'),
      theme: { set() {} },
      i18n,
      host: () => ({ theme: null, density: null }),
    });
    await client.set({ ui_language: 'fr' });
    await client.set({ ui_language: 'en' });
    expect(calls).toEqual(['fr', 'en']);
  });
});
