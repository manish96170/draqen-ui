import { useCallback, useEffect, useRef, useState } from 'react';
import { moveItem } from '@/platform/dnd/index.js';
import { startSession } from './autoscroll.js';

/** @template T @param {readonly T[]} items @param {number} from @param {number} to @returns {T[]} */
export const reordered = (items, from, to) => [...moveItem(items, from, to)];

/**
 * Pointer drag state for the grip: `onDrag.start/track/end`, `drag` is `{ from, over }` while dragging.
 * @param {(from: number, to: number) => void} onDrop
 */
export function usePointerDrag(onDrop) {
  const ul = useRef(/** @type {HTMLUListElement | null} */ (null));
  const [drag, setDrag] = useState(/** @type {{ from: number, over: number } | null} */ (null));
  const session = useRef(/** @type {ReturnType<typeof startSession> | null} */ (null));
  const stop = useCallback(() => {
    session.current?.stop();
    session.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  const onDrag = {
    start: (/** @type {number} */ from, /** @type {number} */ y = 0) => {
      if (ul.current)
        session.current = startSession(ul.current, y, (over) =>
          setDrag((d) => (d && d.over !== over ? { ...d, over } : d)),
        );
      setDrag({ from, over: from });
    },
    track: (/** @type {number} */ y) => session.current?.move(y),
    end: (/** @type {boolean} */ commit) => {
      stop();
      if (drag && commit && drag.over !== drag.from) onDrop(drag.from, drag.over);
      setDrag(null);
    },
  };
  return { ul, drag, onDrag };
}
