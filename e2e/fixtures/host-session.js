// Playwright `test` whose pages behave like a host that already signed the user in: every <draqen-app>
// gets a token provider as soon as it enters the document, so the auth gate lets the shell through.
import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, applyPage) => {
    await page.addInitScript(() => {
      const give = (/** @type {Node} */ node) => {
        if (!(node instanceof Element)) return;
        const apps =
          node.localName === 'draqen-app' ? [node] : [...node.querySelectorAll('draqen-app')];
        // Set after the upgrade: before it, the assignment would shadow the element's accessor.
        void customElements.whenDefined('draqen-app').then(() => {
          for (const el of apps) {
            const host = /** @type {any} */ (el);
            host.tokenProvider = async () => 'e2e-host-token';
          }
        });
      };
      new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(give))).observe(
        document,
        { childList: true, subtree: true },
      );
    });
    await applyPage(page);
  },
});

export { expect };
