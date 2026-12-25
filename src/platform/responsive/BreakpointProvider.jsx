import { useLayoutEffect, useMemo } from 'react';
import { createBreakpointStore } from './breakpoint-store.js';
import { BreakpointContext } from './useBreakpoint.js';

/** Observes the app root and publishes the breakpoint (and `data-bp` on the root). @param {{ rootEl: HTMLElement, children?: import('react').ReactNode }} props */
export function BreakpointProvider({ rootEl, children }) {
  const store = useMemo(() => createBreakpointStore(rootEl), [rootEl]);
  useLayoutEffect(() => store.start(), [store]);
  return <BreakpointContext.Provider value={store}>{children}</BreakpointContext.Provider>;
}
