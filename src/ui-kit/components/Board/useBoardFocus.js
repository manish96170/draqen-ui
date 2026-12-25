import { useCallback, useLayoutEffect, useRef } from 'react';

const FOCUSABLE = '[tabindex="0"], button, a[href]';

/** Focusable element of card `id` inside the board. @param {ParentNode} root @param {string} id */
export function cardTarget(root, id) {
  const li = [...root.querySelectorAll('[data-card-id]')].find(
    (n) => /** @type {HTMLElement} */ (n).dataset.cardId === id,
  );
  return /** @type {HTMLElement | null} */ (li?.querySelector(FOCUSABLE) ?? null);
}

/**
 * Keeps focus on something real. A move that changes column re-creates the card's element, so it asks for focus
 * on it (`focusRequest`). When the card that held focus disappears (deleted, filtered out) focus goes to the card
 * now at its place, else the last card of that column, else the column itself. `track` goes on the board's
 * `onFocus` and remembers the focused card.
 * @param {import('react').RefObject<HTMLElement | null>} root
 * @param {import('react').RefObject<string | null>} focusRequest
 * @param {unknown} columns changes on every data update
 * @param {() => void} endLift called when focus really left the board
 * @returns {{ track: (e: import('react').FocusEvent<HTMLElement>) => void, onBlur: (e: import('react').FocusEvent<HTMLElement>) => void }}
 */
export function useBoardFocus(root, focusRequest, columns, endLift) {
  const last = useRef(/** @type {{ id: string, columnId: string, index: number } | null} */ (null));
  const track = useCallback((/** @type {import('react').FocusEvent<HTMLElement>} */ e) => {
    const li = /** @type {HTMLElement | null} */ (
      /** @type {Element} */ (e.target).closest('[data-card-id]')
    );
    const col = /** @type {HTMLElement | null} */ (li?.closest('[data-column-id]') ?? null);
    if (!li || !col) return;
    const cards = [...col.querySelectorAll('[data-card-id]')];
    last.current = {
      id: li.dataset.cardId ?? '',
      columnId: col.dataset.columnId ?? '',
      index: cards.indexOf(li),
    };
  }, []);
  const onBlur = useCallback(() => {
    setTimeout(() => {
      const el = root.current;
      const active = el && /** @type {Document | ShadowRoot} */ (el.getRootNode()).activeElement;
      if (el && !focusRequest.current && !(active && el.contains(active))) endLift();
    }, 0);
  }, [root, focusRequest, endLift]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after each data update
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const asked = focusRequest.current;
    focusRequest.current = null;
    if (asked) return void cardTarget(el, asked)?.focus();
    const gone = last.current;
    const active = /** @type {Document | ShadowRoot} */ (el.getRootNode()).activeElement;
    if (!gone || el.contains(active) || cardTarget(el, gone.id)) return;
    if (active && active !== el.ownerDocument.body) return;
    const col = [...el.querySelectorAll('[data-column-id]')].find(
      (n) => /** @type {HTMLElement} */ (n).dataset.columnId === gone.columnId,
    );
    const cards = [...(col?.querySelectorAll('[data-card-id]') ?? [])];
    const next = cards[Math.min(gone.index, cards.length - 1)];
    /** @type {HTMLElement | null} */ (
      next?.querySelector(FOCUSABLE) ?? col?.querySelector('[tabindex="-1"]') ?? null
    )?.focus();
    last.current = null;
  }, [columns]);
  return { track, onBlur };
}
