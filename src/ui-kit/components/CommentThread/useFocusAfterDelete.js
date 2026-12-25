import { useLayoutEffect, useRef } from 'react';

/**
 * When the focused comment disappears, focus moves to the comment now at its place (the previous one at the end),
 * or to the composer when none is left. `remember(index)` is called before the delete is reported.
 * @param {string[]} ids comment ids in order
 * @param {() => HTMLElement | null} list returns the list element
 * @param {() => void} fallback focuses the composer
 */
export function useFocusAfterDelete(ids, list, fallback) {
  const pending = useRef(/** @type {number | null} */ (null));
  const key = ids.join('\u0000');
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the set of comments changes
  useLayoutEffect(() => {
    const at = pending.current;
    if (at === null) return;
    pending.current = null;
    const items = list()?.querySelectorAll('[data-comment-id]');
    const next = items?.[Math.min(at, items.length - 1)];
    if (next) /** @type {HTMLElement} */ (next).focus();
    else fallback();
  }, [key]);
  return (/** @type {number} */ index) => {
    pending.current = index;
  };
}
