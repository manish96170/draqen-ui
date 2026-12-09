// Library entry: defines <draqen-app>. Owner feature: F26 (budget <= 6 KB gz, no React here).
// The app itself loads on first connect (src/app/boot.jsx). See F26 sections 9.2 and 9.15.
import { DraqenApp, TAG_NAME } from './element/DraqenApp.js';

export { DraqenApp, TAG_NAME };

if (!customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, DraqenApp);
}
