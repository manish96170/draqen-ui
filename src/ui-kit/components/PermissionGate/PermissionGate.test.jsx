// @vitest-environment jsdom
import { useEffect } from 'react';
import { expect, it, vi } from 'vitest';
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

it('fails closed on sparse arrays even with an own matching permission', async () => {
  const sparse = /** @type {string[]} */ (new Array(2));
  sparse[0] = 'edit';
  const root = await mountShadow(
    <PermissionGate perm="edit" permissions={sparse}>
      Secret
    </PermissionGate>,
  );
  expect(root.textContent).toBe('');
});

it('does not accept a matching permission inherited from an array prototype', async () => {
  const sparse = /** @type {string[]} */ (new Array(1));
  const inherited = Object.assign(Object.create(Array.prototype), { 0: 'edit' });
  Object.setPrototypeOf(sparse, inherited);
  const root = await mountShadow(
    <PermissionGate perm="edit" permissions={sparse}>
      Secret
    </PermissionGate>,
  );
  expect(root.textContent).toBe('');
});

it('fails closed with Array.prototype polluted', async () => {
  const prior = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let root;
  try {
    Object.defineProperty(Array.prototype, '0', {
      value: 'edit',
      configurable: true,
      writable: true,
    });
    root = await mountShadow(
      <PermissionGate perm="edit" permissions={new Array(1)}>
        Secret
      </PermissionGate>,
    );
  } finally {
    if (prior) Object.defineProperty(Array.prototype, '0', prior);
    else Reflect.deleteProperty(Array.prototype, '0');
  }
  expect(root.textContent).toBe('');
});

it('never mounts denied children in any mode', async () => {
  const mounted = vi.fn();
  function Secret() {
    useEffect(() => {
      mounted();
    }, []);
    return <span>Secret</span>;
  }
  await mountShadow(
    <>
      <PermissionGate perm="edit" permissions={[]}>
        <Secret />
      </PermissionGate>
      <PermissionGate perm="edit" permissions={[]} mode="disable">
        <Secret />
      </PermissionGate>
      <PermissionGate perm="edit" permissions={[]} mode="replace" fallback="Denied">
        <Secret />
      </PermissionGate>
    </>,
  );
  expect(mounted).not.toHaveBeenCalled();
});
