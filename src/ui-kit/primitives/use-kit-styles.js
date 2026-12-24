// Installs a component's stylesheet into the app root (shadow root or element) the first time a component
// that needs it mounts, and removes it with the last one. Without an installer (unit tests) it is a no-op.
import { useContext, useLayoutEffect } from 'react';
import { StylesContext } from '@/platform/shell/styles-context.js';

/** @typedef {{ shadow: string, layered: string, plain: string }} Variants */
const registry = new WeakMap();

/** @param {string} id @param {Variants} variants */
export function useKitStyles(id, variants) {
  const install = useContext(StylesContext);
  useLayoutEffect(() => {
    if (!install) return undefined;
    /** @type {Map<string, { n: number, dispose: () => void }>} */
    let sheets = registry.get(install);
    if (!sheets) registry.set(install, (sheets = new Map()));
    let entry = sheets.get(id);
    if (!entry) sheets.set(id, (entry = { n: 0, dispose: install(`kit-${id}`, variants) }));
    const own = entry;
    own.n += 1;
    return () => {
      own.n -= 1;
      if (own.n > 0) return;
      own.dispose();
      sheets.delete(id);
    };
  }, [install, id, variants]);
}
