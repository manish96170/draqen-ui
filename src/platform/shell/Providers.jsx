import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';

// Placeholders: later PRs fill the store (ADR-012), i18n (F26 i18n runtime) and theme (design-system 3).
/** @typedef {{ children?: import('react').ReactNode }} Slot */
/** @param {Slot} p */
const StoreProvider = ({ children }) => children;
/** @param {Slot} p */
const I18nProvider = ({ children }) => children;
/** @param {Slot} p */
const ThemeProvider = ({ children }) => children;

/**
 * App-wide providers. Overlays (React Aria Modal, Popover, Tooltip) render into `layerRoot`, a
 * container inside the app root (shadow root or <draqen-app>), never into document.body.
 * @param {{ layerRoot: HTMLElement, children?: import('react').ReactNode }} props
 */
export function Providers({ layerRoot, children }) {
  return (
    <PortalProvider getContainer={() => layerRoot}>
      <StoreProvider>
        <I18nProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </I18nProvider>
      </StoreProvider>
    </PortalProvider>
  );
}
