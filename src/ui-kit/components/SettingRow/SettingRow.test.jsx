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
