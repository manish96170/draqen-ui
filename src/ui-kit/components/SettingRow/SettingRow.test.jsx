// @vitest-environment jsdom
import { useState } from 'react';
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { click, press } from '../../test/overlay.testkit.jsx';
import { SettingRow } from './index.jsx';
function Example() {
  const [source, setSource] = useState('overridden');
  return (
    <SettingRow
      label="Theme"
      source={/** @type {'inherited'|'overridden'} */ (source)}
      onReset={() => setSource('inherited')}
    >
      <input aria-label="Theme" />
    </SettingRow>
  );
}
it('restores focus to the control when reset disappears', async () => {
  const root = await mountShadow(<Example />);
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  button.focus();
  press('Enter', button, { composed: true });
  click(button);
  expect(root.activeElement).toBe(root.querySelector('input'));
  expect(root.querySelector('button')).toBeNull();
  expect(root.querySelector('[role="status"]')?.textContent).toContain('Reset requested');
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});

function ReplacingExample() {
  const [overridden, setOverridden] = useState(true);
  return (
    <SettingRow
      label="Theme"
      source={overridden ? 'overridden' : 'inherited'}
      onReset={() => setOverridden(false)}
    >
      <input key={String(overridden)} aria-label="Theme" />
    </SettingRow>
  );
}
it('focuses the replacement control after reset renders it', async () => {
  const root = await mountShadow(<ReplacingExample />);
  const old = root.querySelector('input');
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  button.focus();
  click(button);
  expect(root.querySelector('input')).not.toBe(old);
  expect(root.activeElement).toBe(root.querySelector('input'));
});

it('updates the live region again for consecutive identical reset requests', async () => {
  const root = await mountShadow(
    <SettingRow label="Theme" source="overridden" onReset={() => {}}>
      <input aria-label="Theme" />
    </SettingRow>,
  );
  const status = /** @type {HTMLElement} */ (root.querySelector('[role="status"]'));
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  click(button);
  const first = status.textContent;
  click(button);
  expect(status.textContent).not.toBe(first);
  expect(status.textContent).toContain('Reset requested for Theme');
});
