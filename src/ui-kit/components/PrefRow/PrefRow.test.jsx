// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { click, press } from '../../test/overlay.testkit.jsx';
import { PrefRow } from './index.jsx';
it('keeps a locked switch focusable, described and immutable on keyboard and click', async () => {
  const change = vi.fn();
  const root = await mountShadow(
    <PrefRow kind="switch" label="Motion" value locked onChange={change} />,
  );
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  button.focus();
  press(' ', button, { composed: true });
  click(button);
  expect(root.activeElement).toBe(button);
  expect(button.getAttribute('role')).toBe('switch');
  expect(button.getAttribute('aria-checked')).toBe('true');
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(
    root.querySelector(`[id="${button.getAttribute('aria-describedby')?.split(' ')[0]}"]`)
      ?.textContent,
  ).toContain('administrator');
  expect(change).not.toHaveBeenCalled();
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});

it('shows the effective select value and source without exposing the original select', async () => {
  const change = vi.fn();
  const root = await mountShadow(
    <PrefRow
      label="Theme"
      value="dark"
      options={[{ id: 'dark', label: 'Dark' }]}
      locked
      from="Workspace"
      onChange={change}
    />,
  );
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  button.focus();
  press('Enter', button, { composed: true });
  click(button);
  expect(root.activeElement).toBe(button);
  expect(button.textContent).toBe('Dark');
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(root.textContent).toContain('Workspace');
  expect(change).not.toHaveBeenCalled();
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});
