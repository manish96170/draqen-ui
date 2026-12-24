import { useCallback, useEffect, useRef, useState } from 'react';
import { useRoute } from '@/platform/router/react.jsx';

/**
 * Open state of the sidebar on narrow screens. It closes after a navigation and on Escape, which
 * returns focus to the toggle. `skip` focuses the main landmark (skip link).
 */
export function useNavDrawer() {
  const [open, setOpen] = useState(false);
  const appRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const mainRef = useRef(/** @type {HTMLElement | null} */ (null));
  const toggleRef = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const { path } = useRoute();
  // biome-ignore lint/correctness/useExhaustiveDependencies: path is the trigger that closes the drawer
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const app = appRef.current;
    if (!open || !app) return undefined;
    const onKey = (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    app.addEventListener('keydown', onKey);
    return () => app.removeEventListener('keydown', onKey);
  }, [open]);
  const toggle = useCallback(() => setOpen((v) => !v), []);
  const skip = useCallback(() => mainRef.current?.focus(), []);
  return { open, toggle, skip, appRef, mainRef, toggleRef };
}
