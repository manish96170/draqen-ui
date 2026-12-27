// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { press } from '../../test/overlay.testkit.jsx';
import { PermissionGate } from './index.jsx';
it('fails closed on malformed permission strings and provides a focusable reason', async () => {
  const root = await mountShadow(
    <PermissionGate
      perm="edit"
      permissions={/** @type {any} */ ('edit-more')}
      mode="disable"
      disabledLabel="Edit"
    >
      <button type="button">Danger</button>
    </PermissionGate>,
  );
  const button = /** @type {HTMLButtonElement} */ (root.querySelector('button'));
  button.focus();
  press('Enter', button, { composed: true });
  expect(root.activeElement).toBe(button);
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(
    root.querySelector(`[id="${button.getAttribute('aria-describedby')}"]`)?.textContent,
  ).toContain('permission');
  expect(root.textContent).not.toContain('Danger');
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});
it('renders children only on exact membership and fallback only in replace mode', async () => {
  const root = await mountShadow(
    <>
      <PermissionGate perm="edit" permissions={['edit']}>
        Allowed
      </PermissionGate>
      <PermissionGate perm="edit" permissions={[]} mode="replace" fallback="Denied">
        Secret
      </PermissionGate>
    </>,
  );
  expect(root.textContent).toBe('AllowedDenied');
});

it('hides by default when permission data or any array entry is malformed', async () => {
  const root = await mountShadow(
    <>
      <PermissionGate perm="edit">Missing</PermissionGate>
      <PermissionGate perm="edit" permissions={/** @type {any} */ (['edit', null])}>
        Malformed
      </PermissionGate>
      <PermissionGate perm="edit" permissions={['edit.more']}>
        Partial
      </PermissionGate>
    </>,
  );
  expect(root.textContent).toBe('');
});
