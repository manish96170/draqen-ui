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

it('keeps the filter and focused input across settings route IDs', async () => {
  const { scope, router } = await mountPrefs({ path: '/settings', shadow: true });
  const input = /** @type {HTMLInputElement} */ (scope.querySelector('.dq-settings input'));
  act(() => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, 'notif');
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
  await act(async () => void (await router.navigate('/preferences/notifications')));
  expect(scope.querySelector('.dq-settings input')).toBe(input);
  expect(input.value).toBe('notif');
  expect(/** @type {ShadowRoot} */ (scope).activeElement).toBe(input);
});

it('marks the displayed fallback as current for disallowed and unknown sections', async () => {
  const { scope, router } = await mountPrefs({
    path: '/preferences/shortcuts?source=host#sample',
    memberType: 'customer',
    shadow: true,
  });
  expect(scope.querySelector('.dq-settings [aria-current=page]')?.textContent).toBe('Preferences');
  await vi.waitFor(() => expect(router.getState().path).toBe('/preferences/appearance'));
  expect(router.getState().search).toBe('?source=host');
  expect(router.getState().hash).toBe('#sample');
  expect(router.canGo(-1)).toBe(false);
});

it('uses the appearance fallback for an unknown section', async () => {
  const { scope, router } = await mountPrefs({
    path: '/preferences/unknown',
    memberType: 'internal',
    shadow: true,
  });
  expect(scope.querySelector('.dq-settings [aria-current=page]')?.textContent).toBe('Preferences');
  await vi.waitFor(() => expect(router.getState().path).toBe('/preferences/appearance'));
});

it('shows a polite visible empty result for a search with no matches', async () => {
  const { scope } = await mountPrefs({ path: '/settings', shadow: true });
  const input = /** @type {HTMLInputElement} */ (scope.querySelector('.dq-settings input'));
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, 'zzzz');
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
  await wait(350);
  const status = scope.querySelector('.dq-settings nav [role=status]');
  expect(status?.textContent).toBe('No settings match your search.');
  expect(status?.hasAttribute('hidden')).toBe(false);
});

it('uses the phone breakpoint for a stacked settings layout', async () => {
  const { scope } = await mountPrefs({ path: '/settings', shadow: true, bp: 'phone' });
  expect(scope.querySelector('.dq-settings')?.hasAttribute('data-phone')).toBe(true);
});
