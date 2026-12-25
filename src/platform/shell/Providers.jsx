import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { I18nProvider } from '@/platform/i18n/react.js';
import { StoreProvider } from '@/platform/store/react.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { StylesContext } from '@/platform/shell/styles-context.js';
import { KeymapProvider } from '@/platform/keymap/react.jsx';
import { BreakpointProvider } from '@/platform/responsive/BreakpointProvider.jsx';

// The theme needs no provider: it is bound to the app root as `data-theme` (see boot.jsx) and
// tokens.css does the rest.

/**
 * App-wide providers. Overlays (React Aria Modal, Popover, Tooltip) render into `layerRoot`, a
 * container inside the app root (shadow root or <draqen-app>), never into document.body.
 * @param {{ layerRoot: HTMLElement, i18n: import('@/platform/i18n/runtime.js').I18n,
 *   store: import('@/platform/store/create-store.js').DraqenStore,
 *   router: ReturnType<typeof import('@/platform/router/router.js').createRouter>,
 *   keymap: import('@/platform/keymap/keymap.js').Keymap, rootEl: HTMLElement,
 *   installStyle?: import('./styles-context.js').StyleInstaller,
 *   children?: import('react').ReactNode }} props
 */
export function Providers({
  layerRoot,
  i18n,
  router,
  store,
  keymap,
  rootEl,
  installStyle,
  children,
}) {
  return (
    <PortalProvider getContainer={() => layerRoot}>
      <StylesContext.Provider value={installStyle ?? null}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={rootEl}>
                <BreakpointProvider rootEl={rootEl}>{children}</BreakpointProvider>
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </StylesContext.Provider>
    </PortalProvider>
  );
}
