import { expect, test } from '../../fixtures/host-session.js';

// Remove <draqen-app> while a React Aria dialog is open: everything the dialog did to the host page
// (inert / aria-hidden marks, overflow lock) and everything the element injected must be undone.
for (const mount of ['shadow', 'light']) {
  test(`removing <draqen-app> with an open dialog restores the host page (${mount})`, async ({
    page,
  }) => {
    await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
    await expect(page.getByTestId('probe-open')).toBeVisible();
    const snapshot = () =>
      page.evaluate(() => ({
        // Decorative icons (svg[aria-hidden]) and empty reserved slots (e.g. the history placeholder while its chunk loads)
        // are static markup, not marks left by a dialog: those marks sit on non-empty siblings.
        marked: [...document.querySelectorAll('[inert], [aria-hidden]:not(svg):not(:empty)')].map(
          (n) => n.id || n.nodeName,
        ),
        htmlStyle: document.documentElement.getAttribute('style') ?? '',
        body: [...document.body.children]
          .filter((n) => !n.hasAttribute('data-live-announcer'))
          .map((n) => n.nodeName + (n.id ? `#${n.id}` : '')),
        shadowSheets:
          document.querySelector('draqen-app')?.shadowRoot?.adoptedStyleSheets.length ?? 0,
        hostSheets: document.adoptedStyleSheets.length,
      }));
    const before = await snapshot();
    expect(before.marked).toEqual([]);
    await page.getByTestId('probe-open').click();
    await expect(page.getByTestId('probe-dialog')).toBeVisible();
    const open = await snapshot();
    expect(open.marked.length).toBeGreaterThan(0);
    expect(open.htmlStyle).toContain('overflow');
    if (mount === 'shadow') expect(open.shadowSheets).toBeGreaterThan(0);

    await page.evaluate(() => {
      const el = /** @type {any} */ (document.querySelector('draqen-app'));
      /** @type {any} */ (window).__app = el;
      el.remove();
    });
    await page.waitForFunction(() => !(/** @type {any} */ (window).__app.mountMode));

    const after = await snapshot();
    expect(after.marked).toEqual([]);
    expect(after.htmlStyle).not.toContain('overflow');
    expect(after.body.filter((n) => n !== 'DRAQEN-APP')).toEqual(
      before.body.filter((n) => n !== 'DRAQEN-APP'),
    );
    expect(after.hostSheets).toBe(0);
    const leftovers = await page.evaluate(() => {
      const el = /** @type {any} */ (window).__app;
      const tree = el.shadowRoot ?? el;
      return {
        roots: tree.querySelectorAll('.dq-root').length,
        styles: tree.querySelectorAll('style').length,
        sheets: el.shadowRoot ? el.shadowRoot.adoptedStyleSheets.length : 0,
        children: el.childNodes.length,
      };
    });
    expect(leftovers).toEqual({ roots: 0, styles: 0, sheets: 0, children: 0 });
  });
}
