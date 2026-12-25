import { useCallback, useEffect, useRef, useState } from 'react';
import { useBreakpoint } from '@/platform/responsive/useBreakpoint.js';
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
  const bp = useBreakpoint();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a navigation or a change of layout closes the drawer
  useEffect(() => setOpen(false), [path, bp]);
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
  useEffect(() => {
    const app = appRef.current;
    if (!open || !app) return undefined;
    // A tap outside the expanded rail (tablet) closes it; the phone drawer is a modal and handles its own.
    const onDown = (/** @type {PointerEvent} */ e) => {
      const path = e.composedPath();
      const inside = (/** @type {Element | null} */ el) => !!el && path.includes(el);
      if (inside(app.querySelector('[data-dq-slot="sidebar"]')) || inside(toggleRef.current))
        return;
      setOpen(false);
    };
    app.addEventListener('pointerdown', onDown);
    return () => app.removeEventListener('pointerdown', onDown);
  }, [open]);
  const toggle = useCallback(() => setOpen((v) => !v), []);
  const skip = useCallback(() => mainRef.current?.focus(), []);
  return { open, setOpen, toggle, skip, appRef, mainRef, toggleRef };
}
