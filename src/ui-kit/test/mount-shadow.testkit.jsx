import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach } from 'vitest';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createKitI18n } from './kit-i18n.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => {
  for (const fn of cleanups.splice(0)) fn();
});

/** Renders into a real open shadow root (document.getElementById cannot see inside it).
 * @param {import('react').ReactNode} node @returns {Promise<ShadowRoot>} */
export async function mountShadow(node) {
  const i18n = await createKitI18n();
  const host = document.createElement('div');
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const mount = document.createElement('div');
  shadow.append(mount);
  const root = createRoot(mount);
  act(() => root.render(<I18nProvider i18n={i18n}>{node}</I18nProvider>));
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  return shadow;
}
