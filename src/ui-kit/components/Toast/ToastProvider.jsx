import { useCallback, useRef } from 'react';
import { ToastContext } from './context.js';
import { ToastRegion } from './ToastRegion.jsx';
import { useToastApi, useToastStack } from './useToastStack.js';
import { useToastTimers } from './useToastTimers.js';

/**
 * Owns the toast stack and renders the notification region in the layer root. Wrap the app once, inside the i18n
 * provider. Focus is never moved to a new toast; after a toast control is used, focus goes back to where it was.
 * @param {{ children?: import('react').ReactNode }} props
 */
export function ToastProvider({ children }) {
  const { visible, timed, push, dismiss, undoLast } = useToastStack();
  const regionRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const outside = useRef(/** @type {Element | null} */ (null));
  const hold = useToastTimers(timed, dismiss);
  const restore = useCallback(() => {
    const back = outside.current;
    if (back instanceof HTMLElement && back.isConnected) back.focus();
  }, []);
  /** Focus sitting in a toast would be lost when it is removed: put it back where it came from. */
  const guarded = useCallback(
    (/** @type {() => void} */ fn) => {
      const root = /** @type {Document | ShadowRoot} */ (regionRef.current?.getRootNode());
      const focused = regionRef.current?.contains(root?.activeElement ?? null);
      fn();
      if (focused) restore();
    },
    [restore],
  );
  const close = useCallback(
    (/** @type {number} */ id, /** @type {boolean} */ restoreFocus) => {
      dismiss(id);
      if (restoreFocus) restore();
    },
    [dismiss, restore],
  );
  const api = useToastApi({ push, dismiss, undoLast, guarded });
  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastRegion
        toasts={visible}
        onClose={close}
        onHold={hold}
        regionRef={regionRef}
        onEnter={(el) => {
          outside.current = el;
        }}
      />
    </ToastContext.Provider>
  );
}
