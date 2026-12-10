import { useEffect, useRef, useState } from 'react';
import { applyIntent, endLiftOnBlur, handleItemKey, restoreFocus } from './reorder-session.js';
import { useReorderAnnouncer } from './useReorderAnnouncer.js';

/**
 * Keyboard (and handle button) reordering for any list. It renders nothing: spread `itemProps(id)` on each item
 * and render `<ReorderLiveRegion message={message} />` once. `ids` is the current order; `onMove` applies a move.
 * @param {{ ids: readonly string[], nameOf: (id: string) => string, onMove: (id: string, to: number, from: number) => void,
 *   orientation?: 'vertical' | 'horizontal', rtl?: boolean, debounceMs?: number }} options
 * @returns {{ message: string, liftedId: string | null, itemProps: (id: string) => Record<string, unknown>,
 *   handleProps: (id: string, direction: 'up' | 'down') => Record<string, unknown> }}
 */
export function useReorderKeyboard(options) {
  const { ids, nameOf, onMove, orientation = 'vertical', rtl = false, debounceMs = 500 } = options;
  const { message, announce, t } = useReorderAnnouncer(debounceMs);
  const [liftedId, setLifted] = useState(/** @type {string | null} */ (null));
  const ref = useRef(/** @type {import('./reorder-session.js').Session | null} */ (null));
  const s = (ref.current ??= {
    ids,
    nameOf,
    onMove,
    setLifted,
    announce,
    focusBack: null,
    origin: -1,
  });
  Object.assign(s, { ids, nameOf, onMove, announce });
  useEffect(() => restoreFocus(s));
  const layout = { orientation, rtl };
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) =>
    handleItemKey(e, { lifted: liftedId === e.currentTarget.dataset.reorderId, layout, s });
  const onBlur = (/** @type {import('react').FocusEvent<HTMLElement>} */ e) =>
    endLiftOnBlur(e.currentTarget, s);
  const itemProps = (/** @type {string} */ id) => ({
    'data-reorder-id': id,
    'data-lifted': liftedId === id ? '' : undefined,
    'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown',
    onKeyDown,
    onBlur,
  });
  const handleProps = (/** @type {string} */ id, /** @type {'up' | 'down'} */ direction) => ({
    // i18n-key: dnd.reorder.move_up.label, dnd.reorder.move_down.label
    'aria-label': t(`dnd.reorder.move_${direction}.label`, { name: nameOf(id) }),
    onClick: (/** @type {import('react').MouseEvent<HTMLElement>} */ e) => {
      const delta = direction === 'up' ? -1 : 1;
      applyIntent({ type: 'step', delta }, id, e.currentTarget.getRootNode(), s);
    },
  });
  return { message, liftedId, itemProps, handleProps };
}
