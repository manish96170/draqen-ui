import { useState } from 'react';

/**
 * One tab stop for all header controls (sort buttons and resize handles, marked `data-hctl`). From a sort button
 * Left and Right (writing direction) move between controls; on a resize handle those keys resize, so Up and Down
 * move there too. Home and End jump to the first and last control (Home on a handle resets its width instead).
 * @param {string | undefined} firstId the control that holds the tab stop until focus moves
 */
export function useHeaderRoving(firstId) {
  const [current, setCurrent] = useState(/** @type {string | null} */ (null));
  const tab = (/** @type {string} */ id) => ((current ?? firstId) === id ? 0 : -1);
  const onFocus = (/** @type {import('react').FocusEvent<HTMLElement>} */ e) => {
    const id = /** @type {HTMLElement} */ (e.target).dataset.hctl;
    if (id) setCurrent(id);
  };
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    if (target.dataset.hctl === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    const all = /** @type {HTMLElement[]} */ ([...e.currentTarget.querySelectorAll('[data-hctl]')]);
    const at = all.indexOf(target);
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    const to = {
      [next]: at + 1,
      [prev]: at - 1,
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      Home: 0,
      End: all.length - 1,
    }[e.key];
    if (to === undefined || !all[to]) return;
    e.preventDefault();
    all[to].focus();
  };
  return { tab, onKeyDown, onFocus };
}
