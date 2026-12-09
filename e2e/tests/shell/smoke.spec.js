import { expect, test } from '../../fixtures/host-session.js';

test('standalone page mounts <draqen-app> in the light DOM (no shadow root)', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => customElements.get('draqen-app') !== undefined);
  await expect(
    page.locator('draqen-app .dq-root[data-dq-mount="light"] [data-dq-slot="main"]'),
  ).toBeAttached();
  const shadow = await page.evaluate(
    () => document.querySelector('draqen-app')?.shadowRoot ?? null,
  );
  expect(shadow).toBeNull();
});
