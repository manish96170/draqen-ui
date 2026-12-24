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

/** Renders into document.body inside the i18n provider; unmounted after each test.
 * @param {import('react').ReactNode} node @returns {Promise<HTMLElement>} the host element */
export async function mountKit(node) {
  const i18n = await createKitI18n();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(<I18nProvider i18n={i18n}>{node}</I18nProvider>));
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  return host;
}
