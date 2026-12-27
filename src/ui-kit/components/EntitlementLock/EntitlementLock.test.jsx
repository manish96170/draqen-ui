// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { EntitlementLock } from './index.jsx';
it('fails closed on malformed features and names the plan', async () => {
  const root = await mountShadow(
    <EntitlementLock feature="report" features={/** @type {any} */ ('reports')} plan="Pro">
      Secret
    </EntitlementLock>,
  );
  expect(root.textContent).toContain('Requires the Pro plan');
  expect(root.textContent).not.toContain('Secret');
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});
it('shows entitled children', async () => {
  const root = await mountShadow(
    <EntitlementLock feature="report" features={['report']} plan="Pro">
      Reports
    </EntitlementLock>,
  );
  expect(root.textContent).toBe('Reports');
});

it('fails closed on holes, non-string entries, and inherited features', async () => {
  const sparse = /** @type {string[]} */ (new Array(2));
  sparse[0] = 'report';
  const inherited = /** @type {string[]} */ (new Array(1));
  Object.setPrototypeOf(inherited, Object.assign(Object.create(Array.prototype), { 0: 'report' }));
  const root = await mountShadow(
    <>
      <EntitlementLock feature="report" features={sparse} plan="Pro">
        Sparse secret
      </EntitlementLock>
      <EntitlementLock feature="report" features={inherited} plan="Pro">
        Inherited secret
      </EntitlementLock>
      <EntitlementLock feature="report" features={/** @type {any} */ (['report', null])} plan="Pro">
        Invalid secret
      </EntitlementLock>
    </>,
  );
  expect(root.textContent).not.toContain('secret');
});

it('fails closed with Array.prototype polluted', async () => {
  const prior = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let root;
  try {
    Object.defineProperty(Array.prototype, '0', {
      value: 'report',
      configurable: true,
      writable: true,
    });
    root = await mountShadow(
      <EntitlementLock feature="report" features={new Array(1)} plan="Pro">
        Secret
      </EntitlementLock>,
    );
  } finally {
    if (prior) Object.defineProperty(Array.prototype, '0', prior);
    else Reflect.deleteProperty(Array.prototype, '0');
  }
  expect(root.textContent).not.toContain('Secret');
});
