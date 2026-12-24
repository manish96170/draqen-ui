const PAGE = 8;
const composing = (/** @type {import('react').KeyboardEvent} */ e) =>
  e.nativeEvent.isComposing || e.keyCode === 229;

/** @typedef {ReturnType<typeof import('./usePickerState.js').usePickerState> & { multi?: boolean, close: () => void,
 *   onChange: (v: any) => void }} PickerCtx */

/** @param {import('react').KeyboardEvent} e @param {PickerCtx} s */
function navigate(e, s) {
  const step = { ArrowDown: 1, ArrowUp: -1, PageDown: PAGE, PageUp: -PAGE }[e.key];
  if (step !== undefined) s.moveTo(s.active + step);
  else if (e.key === 'Home' && (!s.query || e.ctrlKey)) s.moveTo(0);
  else if (e.key === 'End' && (!s.query || e.ctrlKey)) s.moveTo(s.shown.length - 1);
  else return false;
  e.preventDefault();
  return true;
}

/** @param {import('react').KeyboardEvent} e @param {PickerCtx} s */
function edit(e, s) {
  if (e.key === 'Escape' && s.query) {
    s.setQuery('');
    e.stopPropagation();
  } else if (e.key === 'Tab') s.close();
  else if (e.key === ' ' && s.multi && !s.query) s.pick(s.shown[s.active]);
  else if (e.key === 'Backspace' && s.multi && !s.query && s.selected.size)
    s.onChange([...s.selected].slice(0, -1));
  else return;
  if (e.key !== 'Tab' && e.key !== 'Backspace') e.preventDefault();
}

/**
 * Key handling on the combobox input (focus never leaves it). A key pressed while an IME composes belongs to the
 * IME: it is not handled and Escape does not reach the popover. Enter goes through `useImeSafeEnter` instead.
 * @param {import('react').KeyboardEvent} e @param {PickerCtx} s
 */
export function onPickerKey(e, s) {
  if (composing(e)) {
    e.stopPropagation();
    return;
  }
  if (!navigate(e, s)) edit(e, s);
}

/** Enter: toggle (multi) or choose; Mod+Enter in multi commits and closes. @param {import('react').KeyboardEvent} e @param {PickerCtx} s */
export function onPickerEnter(e, s) {
  e.preventDefault();
  if (s.multi && (e.metaKey || e.ctrlKey)) s.close();
  else s.pick(s.shown[s.active]);
}
