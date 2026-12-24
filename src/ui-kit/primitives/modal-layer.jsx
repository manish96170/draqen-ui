// What a modal overlay needs beyond React Aria: popovers and menus opened inside it render inside it (so they stack
// above it, not behind it in the shared layer root), and the app's scroller is locked (React Aria only locks the
// host document, which is not what scrolls inside <draqen-app>).
import { useEffect, useState } from 'react';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';

/** @type {WeakMap<HTMLElement, { n: number, prev: string }>} */
const locks = new WeakMap();

/** @param {HTMLElement | null} modal the modal element; its root is searched for the scroller */
function useScrollLock(modal) {
  useEffect(() => {
    const root = modal?.getRootNode();
    const scroller = /** @type {HTMLElement | null} */ (
      root instanceof Document || root instanceof ShadowRoot
        ? root.querySelector('[data-dq-slot="main"]')
        : null
    );
    if (!scroller) return undefined;
    const held = locks.get(scroller) ?? { n: 0, prev: scroller.style.overflow };
    held.n += 1;
    locks.set(scroller, held);
    scroller.style.overflow = 'hidden';
    return () => {
      held.n -= 1;
      if (held.n > 0) return;
      scroller.style.overflow = held.prev;
      locks.delete(scroller);
    };
  }, [modal]);
}

/** @returns {[HTMLElement | null, (el: HTMLElement | null) => void]} */
export function useModalElement() {
  const [el, setEl] = useState(/** @type {HTMLElement | null} */ (null));
  useScrollLock(el);
  return [el, setEl];
}

/** @param {{ container: HTMLElement | null, children?: import('react').ReactNode }} props */
export function NestedLayer({ container, children }) {
  return (
    <PortalProvider getContainer={container ? () => container : null}>{children}</PortalProvider>
  );
}
