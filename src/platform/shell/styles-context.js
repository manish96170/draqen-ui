// Lets a lazily loaded widget bring its own stylesheet into the app root (shadow root or element) instead of
// adding it to the first-load bundle. The boot code supplies the installer; without one (unit tests) it is a no-op.
import { createContext, useContext, useLayoutEffect } from 'react';

/** @typedef {(id: string, variants: { shadow: string, layered: string, plain: string }) => () => void} StyleInstaller */
export const StylesContext = createContext(/** @type {StyleInstaller | null} */ (null));

/** Installs the sheet before the first paint of the widget and removes it on unmount.
 * @param {string} id @param {{ shadow: string, layered: string, plain: string }} variants */
export function useInstallStyles(id, variants) {
  const install = useContext(StylesContext);
  useLayoutEffect(() => install?.(id, variants), [install, id, variants]);
}
