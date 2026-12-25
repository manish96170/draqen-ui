import { expect, test } from '../../fixtures/host-session.js';

// The breakpoint follows the app container, not the window (design-system 6.10, F26 9.11).
for (const mount of ['shadow', 'light']) {
  test(`a 500 px host column behaves as a phone in a wide window, ${mount} mount`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await page.goto(`/e2e/fixtures/narrow-host.html?mount=${mount}`);
    await expect(page.locator('.dq-root')).toHaveAttribute('data-bp', 'phone');
    await expect(page.getByRole('navigation', { name: 'Main tabs' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(overflow).toBeLessThanOrEqual(1400);
  });

  test(`a wide column shows the docked sidebar and no bottom bar, ${mount} mount`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
    await expect(page.locator('.dq-root')).toHaveAttribute('data-bp', 'desktop');
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main tabs' })).toBeHidden();
  });
}
