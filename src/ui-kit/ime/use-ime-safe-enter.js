import { useEffect, useMemo, useRef } from 'react';

/** Safari fires compositionend before the keydown that confirmed the composition; that keydown lands within this window. */
const SAFARI_TAIL_MS = 50;
const IME_KEYCODE = 229;

/**
 * Whether an Enter keydown belongs to an IME composition (candidate confirmation), not to the user.
 * @param {{ isComposing?: boolean, keyCode?: number, timeStamp?: number, nativeEvent?: { isComposing?: boolean } }} e keydown event (native or React synthetic)
 * @param {number} endedAt timeStamp of the last compositionend, or -Infinity
 * @returns {boolean}
 */
export function isImeEnter(e, endedAt) {
  const native = /** @type {any} */ (e).nativeEvent ?? e;
  if (native.isComposing || e.isComposing || e.keyCode === IME_KEYCODE) return true;
  return (e.timeStamp ?? 0) - endedAt < SAFARI_TAIL_MS;
}

/**
 * Enter handling that ignores the Enter which confirms an IME candidate (Japanese, Chinese, Korean input).
 * Spread the result on a text input: `<input {...useImeSafeEnter(submit)} />`.
 * Unrelated keys are untouched; Shift+Enter is ignored unless `allowShift` is set.
 * An IME Enter is also stopped in the capture phase, so wrapped components do not act on it.
 * @param {(e: import('react').KeyboardEvent<any>) => void} onEnter called for a real Enter only
 * @param {{ allowShift?: boolean }} [options]
 */
export function useImeSafeEnter(onEnter, options = {}) {
  const endedAt = useRef(-Infinity);
  const composing = useRef(false);
  const latest = useRef({ onEnter, options });
  latest.current = { onEnter, options };
  const reset = () => {
    endedAt.current = -Infinity;
    composing.current = false;
  };
  // A missed compositionend (focus moved away mid-composition) must not block Enter for good.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only writes refs; cleanup runs on unmount
  useEffect(() => reset, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only writes refs and is stable by construction
  return useMemo(() => {
    const imeEnter = (/** @type {import('react').KeyboardEvent<any>} */ e) =>
      e.key === 'Enter' && (composing.current || isImeEnter(e, endedAt.current));
    return {
      onCompositionStart() {
        endedAt.current = -Infinity;
        composing.current = true;
      },
      onCompositionEnd(/** @type {{ timeStamp: number }} */ e) {
        endedAt.current = e.timeStamp;
        composing.current = false;
      },
      onBlur: reset,
      // Capture phase: stops an IME Enter before a wrapping component (React Aria Autocomplete) acts on it.
      onKeyDownCapture(/** @type {import('react').KeyboardEvent<any>} */ e) {
        if (imeEnter(e)) e.stopPropagation();
      },
      onKeyDown(/** @type {import('react').KeyboardEvent<any>} */ e) {
        if (e.key !== 'Enter' || imeEnter(e)) return;
        if (e.shiftKey && !latest.current.options.allowShift) return;
        latest.current.onEnter(e);
      },
    };
  }, []);
}
