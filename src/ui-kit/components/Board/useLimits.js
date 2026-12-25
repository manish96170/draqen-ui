import { useState } from 'react';

/** Per-column card limits: `reveal` widens a column to show index `i`, `more` adds a page. @param {number} perColumn */
export function useLimits(perColumn) {
  const [limits, setLimits] = useState(/** @type {Record<string, number>} */ ({}));
  return {
    limit: (/** @type {string} */ id) => limits[id] ?? perColumn,
    reveal: (/** @type {string} */ id, /** @type {number} */ index) =>
      setLimits((l) => ((l[id] ?? perColumn) > index ? l : { ...l, [id]: index + 1 })),
    more: (/** @type {string} */ id) =>
      setLimits((l) => ({ ...l, [id]: (l[id] ?? perColumn) + perColumn })),
  };
}
