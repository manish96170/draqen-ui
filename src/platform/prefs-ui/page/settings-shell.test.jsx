// @vitest-environment jsdom
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import { press } from '@/ui-kit/test/overlay.testkit.jsx';
import { mountPrefs, wait } from './prefs.testkit.jsx';

it('filters the settings landmark in a shadow root without trapping keyboard focus', async () => {
  const { scope } = await mountPrefs({ path: '/settings', shadow: true, memberType: 'customer' });
  const nav = /** @type {HTMLElement} */ (scope.querySelector('nav[aria-label=Settings]'));
  expect(nav.querySelector('[aria-current=page]')?.textContent).toBe('Preferences');
  const input = /** @type {HTMLInputElement} */ (nav.querySelector('input[type=search]'));
  act(() => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      input,
      'notifications',
    );
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
  press('Escape', input, { composed: true });
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(input);
  expect([...nav.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Notifications']);
  await wait(350);
  await vi.waitFor(() => expect(nav.querySelector('[role=status]')?.textContent).toBe('1 setting'));
});
