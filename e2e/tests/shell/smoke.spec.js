import { expect, test } from '@playwright/test';

test('standalone page registers <draqen-app> with a shadow root', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => customElements.get('draqen-app') !== undefined);
  const hasShadow = await page.evaluate(
    () => document.querySelector('draqen-app')?.shadowRoot?.mode,
  );
  expect(hasShadow).toBe('open');
});
