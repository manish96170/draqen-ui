/** @typedef {{ type: 'lift' | 'drop' | 'cancel' } | { type: 'step', delta: number } | { type: 'edge', end: 'start' | 'end' }} Intent */
/** @typedef {{ orientation: 'vertical' | 'horizontal', rtl: boolean }} Layout */

const EDITABLE = /^(INPUT|TEXTAREA|SELECT)$/;
const IME_KEYCODE = 229;

/** @param {EventTarget | null} target */
const isEditable = (target) =>
  target instanceof HTMLElement && (EDITABLE.test(target.tagName) || target.isContentEditable);

/** @param {string} key @param {Layout} layout @returns {-1 | 0 | 1} */
function direction(key, { orientation, rtl }) {
  const [back, forward] =
    orientation === 'vertical'
      ? ['ArrowUp', 'ArrowDown']
      : rtl
        ? ['ArrowRight', 'ArrowLeft']
        : ['ArrowLeft', 'ArrowRight'];
  return key === forward ? 1 : key === back ? -1 : 0;
}

/** @param {string} key @returns {Intent | null} */
function liftedKey(key) {
  if (key === 'Home') return { type: 'edge', end: 'start' };
  if (key === 'End') return { type: 'edge', end: 'end' };
  if (key === 'Escape') return { type: 'cancel' };
  // Items are not text fields, so an Enter here never confirms an IME candidate (composition is skipped above).
  return key === ' ' || key === 'Enter' ? { type: 'drop' } : null;
}

/** @param {number} dir @param {boolean} shift @returns {Intent | null} */
const altIntent = (dir, shift) => {
  if (!dir) return null;
  return shift ? { type: 'edge', end: dir > 0 ? 'end' : 'start' } : { type: 'step', delta: dir };
};

/** @param {{ keyCode?: number, ctrlKey: boolean, metaKey: boolean, isComposing?: boolean, target: EventTarget | null }} e */
const ignored = (e) =>
  Boolean(
    e.isComposing || e.keyCode === IME_KEYCODE || e.ctrlKey || e.metaKey || isEditable(e.target),
  );

/**
 * Maps a key press on a reorderable item to an intent (design-system 4.4): Space lifts, arrows step, Home/End
 * jump, Space/Enter drop, Escape cancels; Alt+Arrow steps and Alt+Shift+Arrow jumps without a lift.
 * @param {{ key: string, keyCode?: number, altKey: boolean, shiftKey: boolean, ctrlKey: boolean, metaKey: boolean, isComposing?: boolean, target: EventTarget | null }} e
 * @param {boolean} lifted
 * @param {Layout} layout
 * @returns {Intent | null}
 */
export function reorderIntent(e, lifted, layout) {
  const { key } = e;
  if (ignored(e)) return null;
  const dir = direction(key, layout);
  if (e.altKey) return altIntent(dir, e.shiftKey);
  if (e.shiftKey) return null;
  if (!lifted) return key === ' ' ? { type: 'lift' } : null;
  return dir ? { type: 'step', delta: dir } : liftedKey(key);
}
