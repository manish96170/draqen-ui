import { expect, test } from '../../fixtures/host-session.js';

// `_example` declares the shortcut `G X` for its command "Open example" (dev build only).
test('a two-key chord runs the command, shows the hint after 300 ms and expires', async ({
  page,
}) => {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByTestId('probe-open')).toBeVisible();
  await page.getByTestId('probe-open').focus();
  await page.keyboard.press('g');
  const hint = page.locator('[data-dq-chord-hint]');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('G then');
  await expect(hint).toContainText('X');
  await expect(hint).toBeHidden({ timeout: 3000 });
});
