import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { I18nProvider } from '@/platform/i18n/react.js';
import { RouterProvider } from '@/platform/router/react.jsx';

// Placeholder: a later PR fills the store (ADR-012). The theme needs no provider: it is bound to the
// app root as `data-theme` (see boot.jsx) and tokens.css does the rest.
/** @typedef {{ children?: import('react').ReactNode }} Slot */
/** @param {Slot} p */
const StoreProvider = ({ children }) => children;

/**
 * App-wide providers. Overlays (React Aria Modal, Popover, Tooltip) render into `layerRoot`, a
 * container inside the app root (shadow root or <draqen-app>), never into document.body.
 * @param {{ layerRoot: HTMLElement, i18n: import('@/platform/i18n/runtime.js').I18n,
 *   router: ReturnType<typeof import('@/platform/router/router.js').createRouter>,
 *   children?: import('react').ReactNode }} props
 */
export function Providers({ layerRoot, i18n, router, children }) {
  return (
    <PortalProvider getContainer={() => layerRoot}>
      <StoreProvider>
        <I18nProvider i18n={i18n}>
          <RouterProvider router={router}>{children}</RouterProvider>
        </I18nProvider>
      </StoreProvider>
    </PortalProvider>
  );
}
