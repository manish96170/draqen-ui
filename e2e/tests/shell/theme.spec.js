import { expect, test } from '../../fixtures/host-session.js';

const rgb = (/** @type {string} */ hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
};
const readTheme = (/** @type {import('@playwright/test').Page} */ page) =>
  page.locator('.dq-root').evaluate((el) => ({
    theme: el.getAttribute('data-theme'),
    bg: getComputedStyle(el).backgroundColor,
    scheme: getComputedStyle(el).colorScheme,
    dur: getComputedStyle(el).getPropertyValue('--dq-dur-fast').trim(),
  }));

for (const mount of ['shadow', 'light']) {
  test.describe(`theme and tokens, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByTestId('probe-open')).toBeVisible();
    });

    test('system theme follows prefers-color-scheme live', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      expect(await readTheme(page)).toMatchObject({
        theme: 'light',
        bg: rgb('#FCFCFD'),
        scheme: 'light',
      });
      await page.emulateMedia({ colorScheme: 'dark' });
      await expect
        .poll(() => readTheme(page))
        .toMatchObject({ theme: 'dark', bg: rgb('#0F1011'), scheme: 'dark' });
    });

    test('the theme attribute wins over the OS and switches live', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.evaluate(() =>
        document.querySelector('draqen-app')?.setAttribute('theme', 'light'),
      );
      await expect
        .poll(() => readTheme(page))
        .toMatchObject({ theme: 'light', bg: rgb('#FCFCFD') });
      await page.evaluate(() =>
        document.querySelector('draqen-app')?.setAttribute('theme', 'high-contrast'),
      );
      await expect.poll(() => readTheme(page)).toMatchObject({ theme: 'high-contrast' });
      await page.evaluate(() =>
        document.querySelector('draqen-app')?.setAttribute('theme', 'dark'),
      );
      await expect.poll(() => readTheme(page)).toMatchObject({ theme: 'dark', bg: rgb('#0F1011') });
    });

    test('prefers-contrast: more selects high-contrast', async ({ page, browserName }) => {
      test.skip(browserName === 'firefox', 'Playwright cannot emulate prefers-contrast in Firefox');
      await page.emulateMedia({ contrast: 'more' });
      await expect.poll(() => readTheme(page)).toMatchObject({ theme: 'high-contrast' });
      await page.emulateMedia({ contrast: 'no-preference' });
      await expect.poll(() => readTheme(page)).toMatchObject({ theme: 'light' });
    });

    test('forced colours select high-contrast', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await expect.poll(() => readTheme(page)).toMatchObject({ theme: 'high-contrast' });
    });

    test('prefers-reduced-motion zeroes the motion tokens', async ({ page }) => {
      expect((await readTheme(page)).dur).toBe('80ms');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      expect((await readTheme(page)).dur).toBe('0ms');
    });

    test('density attribute changes control height and padding tokens', async ({ page }) => {
      const size = () =>
        page.getByTestId('probe-open').evaluate((el) => {
          const c = getComputedStyle(el);
          return { h: c.minHeight, pad: c.paddingLeft, font: c.fontSize };
        });
      expect(await size()).toEqual({ h: '28px', pad: '8px', font: '13px' });
      await page.evaluate(() =>
        document.querySelector('draqen-app')?.setAttribute('density', 'comfortable'),
      );
      await expect.poll(size).toEqual({ h: '32px', pad: '12px', font: '14px' });
    });

    test('text sizes are rem based: a 24px root font and the text scale both scale the app', async ({
      page,
    }) => {
      const font = () =>
        page.getByTestId('probe-open').evaluate((el) => getComputedStyle(el).fontSize);
      expect(await font()).toBe('13px');
      await page.evaluate(() => (document.documentElement.style.fontSize = '24px'));
      expect(parseFloat(await font())).toBeCloseTo(19.5, 1);
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));
      await page
        .locator('.dq-root')
        .evaluate((el) => el.style.setProperty('--dq-font-scale', '1.125', 'important'));
      expect(parseFloat(await font())).toBeCloseTo(14.625, 1);
    });

    test('an inline !important brand override beats the !important token rules', async ({
      page,
    }) => {
      const bg = () =>
        page.getByTestId('probe-open').evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(await bg()).toBe(rgb('#5E6AD2'));
      await page
        .locator('.dq-root')
        .evaluate((el) => el.style.setProperty('--dq-accent-solid', '#0f766e', 'important'));
      expect(await bg()).toBe(rgb('#0F766E'));
    });

    test('keyboard focus shows the 2px focus ring token', async ({ page }) => {
      await page.getByTestId('probe-open').focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const ring = await page.getByTestId('probe-open').evaluate((el) => {
        const c = getComputedStyle(el);
        return {
          w: c.outlineWidth,
          style: c.outlineStyle,
          color: c.outlineColor,
          offset: c.outlineOffset,
        };
      });
      expect(ring).toEqual({ w: '2px', style: 'solid', color: rgb('#5E6AD2'), offset: '2px' });
    });
  });
}

test.describe('coarse pointers', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'pointer emulation is Chromium only');
  test.use({ hasTouch: true, isMobile: true });

  test('controls are at least 44px and use the comfortable density', async ({ page }) => {
    await page.goto('/e2e/fixtures/hostile-host.html?mount=light');
    const btn = page.getByTestId('probe-open');
    await expect(btn).toBeVisible();
    const box = await btn.evaluate((el) => {
      const c = getComputedStyle(el);
      return { h: c.minHeight, w: c.minWidth, pad: c.paddingLeft };
    });
    expect(box).toEqual({ h: '44px', w: '44px', pad: '12px' });
  });
});
