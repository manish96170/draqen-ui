import { test } from '@playwright/test';

test.skip('shell loads (placeholder until F26 lands)', async ({ page }) => {
  await page.goto('/');
});
