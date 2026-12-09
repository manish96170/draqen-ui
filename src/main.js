// Library entry: defines <draqen-app>. Owner feature: F26 (budget <= 6 KB gz, no React here).
// Registration only for now; the app is mounted into the shadow root by later units.
// See docs/features/F26-ui-shell-sync-engine.md section 9.2.

export const TAG_NAME = 'draqen-app';

export class DraqenApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }
}

if (!customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, DraqenApp);
}
