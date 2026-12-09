const EDITABLE_ROLES = new Set(['textbox', 'combobox', 'searchbox', 'spinbutton']);
const NON_TEXT_INPUTS = new Set([
  'button',
  'checkbox',
  'radio',
  'range',
  'submit',
  'reset',
  'image',
]);

/** @param {unknown} target @returns {boolean} whether typing goes into this element */
export function isEditableTarget(target) {
  const el = /** @type {HTMLElement | null} */ (target);
  if (!el || el.nodeType !== 1) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUTS.has(/** @type {HTMLInputElement} */ (el).type);
  if (el.isContentEditable) return true;
  return EDITABLE_ROLES.has(el.getAttribute?.('role') ?? '');
}
