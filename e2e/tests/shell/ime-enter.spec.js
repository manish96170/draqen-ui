import { expect, test } from '../../fixtures/host-session.js';

for (const mount of ['shadow', 'light']) {
  test(`command menu, ${mount} mount: Enter that confirms an IME candidate does not run the command`, async ({
    page,
  }) => {
    await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
    await expect(page.getByTestId('probe-open')).toBeVisible();
    await page.getByTestId('probe-open').focus();
    const mod = await page.evaluate(() => {
      const nav = /** @type {any} */ (navigator);
      const hint = nav.userAgentData?.platform || nav.platform || nav.userAgent;
      return /Mac|iPhone|iPad|iPod/i.test(hint) ? 'Meta' : 'Control';
    });
    await page.keyboard.press(`${mod}+k`);
    const dialog = page.getByRole('dialog', { name: 'Command menu' });
    const input = page.getByRole('combobox', { name: 'Search commands' });
    await input.fill('opexa');
    await expect(input).toHaveAttribute('aria-activedescendant', /.+/);

    await input.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true }));
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          keyCode: 229,
          isComposing: true,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
    });
    await expect(dialog).toBeVisible();

    await input.evaluate((el) =>
      el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true })),
    );
    await page.waitForTimeout(100);
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
  });
}
