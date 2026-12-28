import { expect, test } from '../../fixtures/host-session.js';

// The Customers page (F14) in the real app against the mock API (tools/mock-server). Each test owns a mock scope.
// The `custmanager` identity creates, edits and archives; `custreader` only reads.

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `customers-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeApi(page, scope) {
  await page.route('**/v1/**', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').Page} page @param {string} who */
async function openCustomers(page, who) {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.evaluate((email) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${email}`;
  }, who);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/customers'),
  );
}

test('lists, searches, pages and creates a customer with the keyboard after a validation error', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openCustomers(page, 'custmanager@example.test');
  await expect(page.getByRole('heading', { name: 'Customers', level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Acme Corp/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Legacy Ltd/ })).toHaveCount(0);
  await expect(page.getByText('Not available yet').first()).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(51);
  await page.getByRole('button', { name: 'Load more customers' }).click();
  await expect(page.getByRole('row')).toHaveCount(52);

  await page.getByRole('combobox', { name: 'Search customers' }).fill('globex');
  await expect(page.getByRole('row', { name: /Globex/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Acme Corp/ })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Search customers' }).fill('');

  await page.getByRole('button', { name: 'New customer' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'New customer' }) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create customer' }).click();
  await expect(dialog.getByText('Enter a name for the customer.')).toBeVisible();
  await dialog.getByLabel('Name').fill('Hooli');
  await dialog.getByRole('button', { name: 'Create customer' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('combobox', { name: 'Search customers' }).fill('hooli');
  await expect(page.getByRole('row', { name: /Hooli/ })).toBeVisible();
});

test('a customer opens in a drawer with contacts, domains and notes, and can be archived', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openCustomers(page, 'custmanager@example.test');
  const row = page.getByRole('row', { name: /Acme Corp/ });
  await row.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Acme Corp' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('ada@acme.example.test')).toBeVisible();
  await drawer.getByRole('tab', { name: 'Domains' }).click();
  await expect(drawer.getByText('acme.example.test').first()).toBeVisible();
  await drawer.getByRole('tab', { name: 'Notes' }).click();
  await expect(drawer.getByText('Renewal call booked for March.')).toBeVisible();
  await expect(drawer.getByRole('button', { name: /Merge/ })).toBeDisabled();
  await drawer.getByRole('button', { name: 'Archive', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Archive customer' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('row', { name: /Acme Corp/ })).toHaveCount(0);
});

test('a plain reader sees the customers but has no create, edit or archive', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openCustomers(page, 'custreader@example.test');
  await expect(page.getByRole('row', { name: /Acme Corp/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New customer' })).toHaveCount(0);
  await page.getByRole('row', { name: /Acme Corp/ }).focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Acme Corp' });
  await expect(drawer.getByText('ada@acme.example.test')).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
  await expect(drawer.getByRole('button', { name: 'Archive', exact: true })).toHaveCount(0);
});

test('a failed list shows the error state and Try again recovers', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  let failures = 3;
  await page.route(/\/v1\/customers\?/, (route) => {
    if (failures-- <= 0) return route.fallback();
    return route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'server_error',
        status: 500,
        code: 'server_error',
      }),
    });
  });
  await openCustomers(page, 'custmanager@example.test');
  await expect(page.getByText('Could not load customers')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('row', { name: /Acme Corp/ })).toBeVisible();
});
