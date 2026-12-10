import { useEffect, useRef, useState } from 'react';
import { bindTheme, normalizeTheme } from '@/platform/theme/theme.js';

/** The theme setting of the host element, until the user picks one. @param {Element | null} el */
function hostTheme(el) {
  const node = el?.closest('.dq-root')?.getRootNode();
  const app = node instanceof ShadowRoot ? node.host : el?.closest('draqen-app');
  return normalizeTheme(app?.getAttribute('theme'));
}

/** Persisting preferences belongs to F03: the host learns what the user picked. @param {string} key @param {string} value @param {Element | null} from */
export const announce = (key, value, from) =>
  from?.dispatchEvent(
    new CustomEvent('draqen:preference-change', {
      bubbles: true,
      composed: true,
      detail: { key, value },
    }),
  );

/** The theme setting of the user menu: applied to the app root at once, announced to the host.
 * @param {{ current: HTMLElement | null }} ref an element inside the app root */
export function useThemePicker(ref) {
  const [theme, setTheme] = useState('system');
  const binding = useRef(/** @type {ReturnType<typeof bindTheme> | null} */ (null));
  useEffect(() => {
    setTheme(hostTheme(ref.current));
    return () => binding.current?.dispose();
  }, [ref]);
  return {
    theme,
    /** @param {string} next */
    pick(next) {
      const root = /** @type {HTMLElement | null} */ (ref.current?.closest('.dq-root'));
      if (!root) return;
      binding.current?.dispose();
      binding.current = bindTheme(root, next);
      setTheme(next);
      announce('theme', next, ref.current);
    },
  };
}
