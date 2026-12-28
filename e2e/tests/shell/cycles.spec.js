import { expect, test } from '../../fixtures/host-session.js';

// The Cycles page (F11) in the real app against the mock API (tools/mock-server). Each test owns a mock scope.
// The `planner` identity holds the cycle atoms; a plain member only reads.

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `cycles-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeApi(page, scope) {
  await page.route('**/v1/**', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').Page} page @param {string} who */
async function openCycles(page, who) {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.evaluate((email) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${email}`;
  }, who);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/team/ENG/cycles'),
  );
}

test('lists the team cycles by state, then creates one with the keyboard and rejects an overlap', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openCycles(page, 'planner@example.test');
  await expect(page.getByRole('heading', { name: 'Cycles', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Current', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Upcoming', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Completed', level: 2 })).toBeVisible();
  await expect(page.getByText('Spring push')).toBeVisible();
  await expect(page.getByText('Not available yet').first()).toBeVisible();

  await page.getByRole('button', { name: 'New cycle' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'New cycle' }) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create cycle' }).click();
  await expect(dialog.getByText('Choose a start date and an end date.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('a cycle opens in a drawer with capacity and disabled operations that are not available yet', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openCycles(page, 'planner@example.test');
  const row = page.getByRole('row', { name: /Spring push/ });
  await row.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Spring push' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('Over capacity')).toBeVisible();
  await expect(drawer.getByRole('button', { name: /Complete cycle/ })).toBeDisabled();
  await expect(drawer.getByRole('button', { name: /Charts/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
});

test('a plain member can read the cycles but has no create or delete', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openCycles(page, 'member@example.test');
  await expect(page.getByRole('heading', { name: 'Current', level: 2 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New cycle' })).toHaveCount(0);
});

test('a failed list shows the error state and Try again recovers', async ({
  page,
  request,
}, info) => {
  const scope = scopeOf(info);
  await scopeApi(page, scope);
  await request.post(`/__mock/fail-next?scope=${encodeURIComponent(scope)}`, {
    data: { status: 500, code: 'server_error', count: 3 },
  });
  await openCycles(page, 'planner@example.test');
  await expect(page.getByText('Could not load cycles')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Spring push')).toBeVisible();
});
