import { useCallback, useMemo, useRef } from 'react';
import { ToastContext } from './context.js';
import { ToastRegion } from './ToastRegion.jsx';
import { useToastStack } from './useToastStack.js';
import { useToastTimers } from './useToastTimers.js';

/**
 * Owns the toast stack and renders the notification region in the layer root. Wrap the app once, inside the i18n
 * provider. Focus is never moved to a new toast; after a toast control is used, focus goes back to where it was.
 * @param {{ children?: import('react').ReactNode }} props
 */
export function ToastProvider({ children }) {
  const { visible, timed, push, dismiss, undoLast } = useToastStack();
  const outside = useRef(/** @type {Element | null} */ (null));
  const hold = useToastTimers(timed, dismiss);
  const close = useCallback(
    (/** @type {number} */ id, /** @type {boolean} */ restoreFocus) => {
      dismiss(id);
      const back = outside.current;
      if (restoreFocus && back instanceof HTMLElement && back.isConnected) back.focus();
    },
    [dismiss],
  );
  const api = useMemo(() => ({ push, dismiss, undoLast }), [push, dismiss, undoLast]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastRegion
        toasts={visible}
        onClose={close}
        onHold={hold}
        onEnter={(el) => {
          outside.current = el;
        }}
      />
    </ToastContext.Provider>
  );
}
