import { expect, test } from '../../fixtures/host-session.js';

/** @typedef {import('@playwright/test').Page} Page */

/** @param {Page} page */
const rootInfo = (page) =>
  page.evaluate(() => {
    const app = document.querySelector('draqen-app');
    const root = /** @type {HTMLElement} */ ((app?.shadowRoot ?? app)?.querySelector('.dq-root'));
    const probe = /** @type {HTMLElement} */ (root.querySelector('#i18n-probe'));
    const cs = getComputedStyle(probe);
    return {
      dir: root.getAttribute('dir'),
      lang: root.getAttribute('lang'),
      direction: getComputedStyle(root).direction,
      probeDirection: cs.direction,
      marginLeft: cs.marginLeft,
      marginRight: cs.marginRight,
      text: probe.textContent,
      hostDir: document.documentElement.getAttribute('dir'),
      hostLang: document.documentElement.lang,
      hostDirection: getComputedStyle(document.body).direction,
    };
  });

/** @param {Page} page @param {string} locale */
const setLocale = async (page, locale) => {
  const res = await page.evaluate(async (l) => {
    const r = await /** @type {any} */ (window).__i18n.setLocale(l);
    return { ok: r.ok, locale: /** @type {any} */ (window).__i18n.locale };
  }, locale);
  // Wait until the root shows the new locale, so a late write by another binding cannot go unnoticed here.
  await page.waitForFunction((l) => {
    const app = document.querySelector('draqen-app');
    return (app?.shadowRoot ?? app)?.querySelector('.dq-root')?.getAttribute('lang') === l;
  }, res.locale);
  return res;
};

for (const mount of ['shadow', 'light']) {
  test.describe(`locale switching and RTL, hostile host, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/i18n-host.html?mount=${mount}`);
      await page.waitForFunction(() => /** @type {any} */ (window).__ready === true);
      const hasShadow = await page.evaluate(() =>
        Boolean(document.querySelector('draqen-app')?.shadowRoot),
      );
      expect(hasShadow).toBe(mount === 'shadow');
    });

    test('starts in English, left to right', async ({ page }) => {
      const s = await rootInfo(page);
      expect(s).toMatchObject({ dir: 'ltr', lang: 'en', direction: 'ltr' });
    });

    test('switches to Arabic at runtime: dir, lang, mirrored logical margin, Arabic plural, no reload', async ({
      page,
    }) => {
      await page.evaluate(() => {
        /** @type {any} */ (window).__sentinel = 'same page';
      });
      expect(await setLocale(page, 'ar')).toEqual({ ok: true, locale: 'ar' });
      const s = await rootInfo(page);
      expect(s).toMatchObject({ dir: 'rtl', lang: 'ar', direction: 'rtl', probeDirection: 'rtl' });
      expect(s.marginRight).toBe('20px');
      expect(s.marginLeft).toBe('0px');
      // Engines differ on the default digits for ar (Latin or Arabic-Indic), so ask the engine.
      const three = await page.evaluate(() => new Intl.NumberFormat('ar').format(3));
      expect(s.text).toBe(`مرحبا Ada | ${three} ملفات | English only`);
      expect(await page.evaluate(() => /** @type {any} */ (window).__sentinel)).toBe('same page');
    });

    test('the host page is never touched, even though its stylesheet forces ltr', async ({
      page,
    }) => {
      await setLocale(page, 'ar');
      const s = await rootInfo(page);
      expect(s.hostDir).toBeNull();
      expect(s.hostLang).toBe('en');
      expect(s.hostDirection).toBe('ltr');
    });

    test('goes back to left to right and uses regional overrides with base fallback', async ({
      page,
    }) => {
      await setLocale(page, 'ar');
      await setLocale(page, 'fr-CA');
      const s = await rootInfo(page);
      expect(s).toMatchObject({
        dir: 'ltr',
        lang: 'fr-CA',
        direction: 'ltr',
        probeDirection: 'ltr',
      });
      expect(s.marginLeft).toBe('20px');
      expect(s.text).toBe('Allô Ada | 3 fichiers | English only');
    });

    test('pseudo-locale marks every string and a pseudo-RTL locale flips direction', async ({
      page,
    }) => {
      await setLocale(page, 'en-XA');
      expect(
        (await rootInfo(page)).text
          ?.split(' | ')
          .every((p) => p.startsWith('[') && p.endsWith(']')),
      ).toBe(true);
      await setLocale(page, 'ar-XB');
      expect(await rootInfo(page)).toMatchObject({ dir: 'rtl', direction: 'rtl' });
    });

    test('a failed catalogue load keeps the current language and the retry succeeds', async ({
      page,
    }) => {
      await page.evaluate(() => /** @type {any} */ (window).__failing.add('es'));
      expect(await setLocale(page, 'es')).toEqual({ ok: false, locale: 'en' });
      expect((await rootInfo(page)).lang).toBe('en');
      await page.evaluate(() => /** @type {any} */ (window).__failing.delete('es'));
      expect(await setLocale(page, 'es')).toEqual({ ok: true, locale: 'es' });
      expect((await rootInfo(page)).text).toBe('Hola Ada | 3 files | English only');
    });

    test('negotiation maps navigator-style lists to the supported set', async ({ page }) => {
      const picked = await page.evaluate(() =>
        /** @type {any} */ (window).__negotiate(['de-DE', 'es-AR', 'en']),
      );
      expect(picked).toBe('es');
    });
  });
}
