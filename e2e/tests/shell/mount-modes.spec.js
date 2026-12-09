import { expect, test } from '../../fixtures/host-session.js';

/** Deep active element, descending through open shadow roots. */
const deepActive = () => {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

for (const mount of ['shadow', 'light']) {
  test.describe(`hostile host page, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        const added = { head: /** @type {string[]} */ ([]), body: /** @type {string[]} */ ([]) };
        /** @type {any} */ (window).__added = added;
        new MutationObserver((records) => {
          for (const r of records) {
            const list =
              r.target === document.head
                ? added.head
                : r.target === document.body
                  ? added.body
                  : null;
            r.addedNodes.forEach((n) =>
              list?.push(n.nodeName + ('id' in n && n.id ? `#${n.id}` : '')),
            );
          }
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByTestId('probe-open')).toBeVisible();
    });

    test('mount mode', async ({ page }) => {
      const hasShadow = await page.evaluate(() =>
        Boolean(document.querySelector('draqen-app')?.shadowRoot),
      );
      expect(hasShadow).toBe(mount === 'shadow');
    });

    test('host styles do not reach the app', async ({ page }) => {
      const s = await page.getByTestId('probe-open').evaluate((el) => {
        const c = getComputedStyle(el);
        return {
          font: c.fontFamily,
          color: c.color,
          display: c.display,
          padding: c.padding,
          cursor: c.cursor,
          size: c.fontSize,
        };
      });
      expect(s.font).not.toContain('Courier');
      expect(s.font).toContain('system-ui');
      expect(s.color).toBe('rgb(255, 255, 255)');
      expect(s.display).toBe('inline-flex');
      expect(s.padding).toBe('6px 8px');
      expect(s.cursor).toBe('pointer');
      expect(s.size).toBe('13px');
    });

    test('inherited properties from the host are reset on the app root and reach the app', async ({
      page,
    }) => {
      const read = (/** @type {Element} */ el) => {
        const c = getComputedStyle(el);
        return {
          direction: c.direction,
          textAlign: c.textAlign,
          letterSpacing: c.letterSpacing,
          wordSpacing: c.wordSpacing,
          textTransform: c.textTransform,
          whiteSpace: c.whiteSpace,
          lineHeight: c.lineHeight,
          fontSize: c.fontSize,
          pointerEvents: c.pointerEvents,
          visibility: c.visibility,
        };
      };
      const expected = {
        direction: 'ltr',
        textAlign: 'start',
        letterSpacing: 'normal',
        wordSpacing: '0px',
        textTransform: 'none',
        whiteSpace: 'normal',
        lineHeight: '19.5px',
        fontSize: '13px',
        pointerEvents: 'auto',
        visibility: 'visible',
      };
      const root = await page.locator('.dq-root').evaluate(read);
      expect(root).toEqual(expected);
      const heading = await page.getByTestId('probe-open').evaluate(read);
      expect(heading).toMatchObject({
        direction: 'ltr',
        letterSpacing: 'normal',
        textTransform: 'none',
        pointerEvents: 'auto',
      });
    });

    test('app styles do not reach the host page', async ({ page }) => {
      const host = await page.evaluate(() => {
        const p = getComputedStyle(/** @type {Element} */ (document.getElementById('host-p')));
        const b = getComputedStyle(/** @type {Element} */ (document.getElementById('host-btn')));
        return {
          font: p.fontFamily,
          size: p.fontSize,
          color: b.color,
          display: b.display,
          padding: b.padding,
        };
      });
      expect(host.font).toContain('Courier');
      expect(host.size).toBe('16px');
      expect(host.color).toBe('rgb(255, 0, 0)');
      expect(host.display).toBe('inline');
      expect(host.padding).toBe('0px');
    });

    test('a React Aria Dialog traps focus inside the app and returns it on Esc', async ({
      page,
    }) => {
      await page.getByTestId('probe-open').click();
      const dialog = page.getByTestId('probe-dialog');
      await expect(dialog).toBeVisible();
      const inApp = await dialog.evaluate((el) => {
        const root = el.getRootNode();
        const host = root instanceof ShadowRoot ? root.host : el.closest('draqen-app');
        return host?.tagName === 'DRAQEN-APP' && Boolean(el.closest('.dq-layer-root'));
      });
      expect(inApp).toBe(true);
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press('Tab');
        const trapped = await dialog.evaluate((el, src) => {
          const active = new Function(`return (${src})()`)();
          return el.contains(active);
        }, deepActive.toString());
        expect(trapped).toBe(true);
      }
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId('probe-open')).toBeFocused();
      const state = await page.evaluate(() => ({
        inert: document.querySelectorAll('[inert]').length,
        htmlStyle: document.documentElement.getAttribute('style') ?? '',
      }));
      expect(state.inert).toBe(0);
      expect(state.htmlStyle).not.toContain('overflow');
    });

    test('touches only the documented host nodes (README, host side effects)', async ({ page }) => {
      await page.getByTestId('probe-open').click();
      await expect(page.getByTestId('probe-dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      const added = await page.evaluate(() => /** @type {any} */ (window).__added);
      // The one head node React Aria injects; nothing is appended to body besides the fixture itself.
      expect(added.head.filter((/** @type {string} */ n) => n.startsWith('STYLE')).sort()).toEqual([
        'STYLE#host-hostile-css',
        'STYLE#react-aria-pressable-style',
      ]);
      expect(
        added.body.filter(
          (/** @type {string} */ n) =>
            !/^(#text|#comment|SCRIPT|P#|BUTTON#host|INPUT#host|DIV#slot)/.test(n),
        ),
      ).toEqual([]);
    });
  });
}

// README, "Known limits of light mode": host !important inside a cascade layer beats the dq layer
// unless the host declares `@layer dq` before its own layers. Shadow mode is unaffected.
for (const [host, mount, expected] of [
  ['layered', 'light', 'rgb(255, 0, 0)'],
  ['layer-first', 'light', 'rgb(255, 255, 255)'],
  ['layered', 'shadow', 'rgb(255, 255, 255)'],
]) {
  test(`host layered !important (?host=${host}) vs ${mount} mount: button colour ${expected}`, async ({
    page,
  }) => {
    await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}&host=${host}`);
    const btn = page.getByTestId('probe-open');
    await expect(btn).toBeVisible();
    expect(await btn.evaluate((el) => getComputedStyle(el).color)).toBe(expected);
  });
}
