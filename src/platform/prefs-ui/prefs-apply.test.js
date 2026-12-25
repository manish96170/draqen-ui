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
});
