import { useCallback, useState } from 'react';

export const MIN_WIDTH = 64;
export const KEY_STEP = 8;
const DEFAULT_WIDTH = 160;

/**
 * Column widths in px. `setWidth` clamps to the column's `minWidth` (at least MIN_WIDTH).
 * @param {{ id: string, width?: number, minWidth?: number }[]} columns
 * @returns {[Record<string, number>, (id: string, w: number) => void]}
 */
export function useColumnWidths(columns) {
  const [set, setSet] = useState(/** @type {Record<string, number>} */ ({}));
  const widths = Object.fromEntries(
    columns.map((c) => [c.id, set[c.id] ?? c.width ?? DEFAULT_WIDTH]),
  );
  const setWidth = useCallback(
    (/** @type {string} */ id, /** @type {number} */ w) => {
      const min = Math.max(MIN_WIDTH, columns.find((c) => c.id === id)?.minWidth ?? 0);
      setSet((p) => ({ ...p, [id]: Math.max(min, Math.round(w)) }));
    },
    [columns],
  );
  return [widths, setWidth];
}
