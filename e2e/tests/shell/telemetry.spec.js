import { expect, test } from '../../fixtures/host-session.js';

// Telemetry and the debug HUD (F26-U25) against the mock API. The fixture host always sets `debug` (HUD on);
// `?telemetry=100` is the host opt-in. Each test owns a mock scope so batches never mix.

const MOUNTS = ['shadow', 'light'];

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `tel-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeTelemetry(page, scope) {
  await page.route('**/v1/telemetry/ui', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').APIRequestContext} request @param {string} scope */
const mockState = async (request, scope) =>
  (await (await request.post(`/__mock/state?scope=${encodeURIComponent(scope)}`)).json()).telemetry;

for (const mount of MOUNTS) {
  test.describe(`telemetry and HUD, ${mount} mount`, () => {
    test('the HUD shows live numbers and window.__draqenPerf exposes them', async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      const hud = page.locator('draqen-app [data-dq-hud]');
      await expect(hud).toBeVisible();
      await expect(hud.locator('[data-hud=fps]')).toHaveText(/^FPS \d+$/);
      await expect(hud.locator('[data-hud=route]')).toBeVisible();
      const snap = await page.evaluate(() => /** @type {any} */ (window).__draqenPerf.snapshot());
      expect(snap).toMatchObject({ inp: expect.any(Number), cls: expect.any(Number) });
      const pos = await hud.evaluate((el) => getComputedStyle(el).position);
      expect(pos).toBe('fixed');
    });

    test('without the host opt-in nothing is sent', async ({ page, request }, info) => {
      const scope = scopeOf(info);
      await scopeTelemetry(page, scope);
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await page.getByRole('navigation', { name: 'Main navigation' }).waitFor();
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await page.waitForTimeout(300);
      expect((await mockState(request, scope)).batches).toBe(0);
    });

    test('a boundary error reaches the mock endpoint as identifiers only', async ({
      page,
      request,
    }, info) => {
      const scope = scopeOf(info);
      await scopeTelemetry(page, scope);
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}&telemetry=100`);
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      await page.evaluate(() =>
        /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example/crash/now'),
      );
      await expect(page.locator('draqen-app [role="alert"][data-dq-error="route"]')).toBeVisible();
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await expect
        .poll(async () => (await mockState(request, scope)).batches, { timeout: 10_000 })
        .toBeGreaterThan(0);
      const { events } = await mockState(request, scope);
      const error = events.find((/** @type {any} */ e) => e.name === 'ui_error');
      expect(error).toMatchObject({
        kind: 'error',
        code: 'render_failed',
        route_id: 'example.crash',
        attrs: { boundary: 'route', fatal: false },
      });
      expect(Object.keys(error).sort()).toEqual(
        ['attrs', 'code', 'kind', 'name', 'route_id', 't']
          .concat(error.request_id ? ['request_id'] : [])
          .sort(),
      );
      const wire = JSON.stringify(events);
      expect(wire).not.toMatch(/message|Example feature page|ada@example/);
    });
  });
}
