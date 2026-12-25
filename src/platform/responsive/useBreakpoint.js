import { createContext, useContext, useSyncExternalStore } from 'react';

/** @typedef {'phone' | 'tablet' | 'desktop'} Breakpoint */
/** @typedef {{ get: () => Breakpoint, subscribe: (fn: () => void) => () => void }} BreakpointStore */

/** Container width in px, not window width (design-system 6.10): phone < 640, tablet 640 to 1023, desktop >= 1024. A width of 0 (hidden, not laid out) is unknown. @param {number} width @returns {Breakpoint | null} */
export const bpOf = (width) => {
  if (!(width > 0)) return null;
  return width < 640 ? 'phone' : width < 1024 ? 'tablet' : 'desktop';
};

/** Published by `BreakpointProvider`; without one (unit tests, stories) the app counts as desktop. */
export const BreakpointContext = createContext(/** @type {BreakpointStore | null} */ (null));

const none = () => () => {};
const desktop = () => /** @type {Breakpoint} */ ('desktop');

/** The breakpoint of the app container (`.dq-root`), re-rendering when it changes. @returns {Breakpoint} */
export function useBreakpoint() {
  const store = useContext(BreakpointContext);
  return useSyncExternalStore(store?.subscribe ?? none, store?.get ?? desktop, desktop);
}
