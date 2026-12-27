// @vitest-environment jsdom
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import { sessionReady } from '@/platform/store/session.js';
import { press } from '@/ui-kit/test/overlay.testkit.jsx';
import { mountPrefs } from './prefs.testkit.jsx';

vi.mock('@/features/index.generated.js', () => ({
  features: [
    {
      i18n: [],
      routes: [
        {
          id: 'fake.settings',
          path: '/fake-settings',
          guard: { atom: 'admin', entitlement: 'premium' },
        },
      ],
      settingsPages: [
        {
          id: 'fake.settings',
          route: 'fake.settings',
          titleKey: 'prefs.page.title',
          group: 'features',
        },
      ],
    },
  ],
}));

it('keeps a locked setting focusable but does not navigate on Enter or Space', async () => {
  const { scope, store, router } = await mountPrefs({ path: '/settings', shadow: true });
  act(() => store.dispatch(sessionReady({ memberType: 'internal', permissions: ['admin'] })));
  const locked = /** @type {HTMLElement} */ (scope.querySelector('[aria-disabled=true]'));
  expect(locked.textContent).toContain('upgrade required');
  expect(locked.tagName).toBe('BUTTON');
  act(() => locked.focus());
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(locked);
  press('Enter', locked, { composed: true });
  press(' ', locked, { composed: true });
  expect(router.getState().path).toBe('/settings');
});
