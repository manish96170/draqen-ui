// @vitest-environment jsdom
import { act } from 'react';
import { expect, it } from 'vitest';
import { sessionReady } from '@/platform/store/session.js';
import { press } from '@/ui-kit/test/overlay.testkit.jsx';
import { mountPrefs } from './prefs.testkit.jsx';

it('restores focus to search if a focused entry is removed from the shadow tree', async () => {
  const { scope, store } = await mountPrefs({
    path: '/settings',
    shadow: true,
    memberType: 'staff',
  });
  const shortcut = /** @type {HTMLElement} */ (
    scope.querySelector('a[href="/preferences/shortcuts"]')
  );
  const input = /** @type {HTMLInputElement} */ (scope.querySelector('.dq-settings input'));
  act(() => shortcut.focus());
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(shortcut);
  act(() => store.dispatch(sessionReady({ memberType: 'customer' })));
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(input);
  press('Escape', input, { composed: true });
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(input);
});
