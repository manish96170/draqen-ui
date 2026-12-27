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
