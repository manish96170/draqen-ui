// Ref callbacks that put focus inside a freshly opened overlay before React Aria's own "focus the container" step
// (which skips when focus is already inside). Elements marked `data-autofocus` win.
const FIELDS = 'input:not([type="hidden"]), textarea, select, [contenteditable="true"]';
const ANY = `${FIELDS}, button, a[href], [tabindex]:not([tabindex="-1"])`;

/** @param {HTMLElement} el @param {string} selector */
function focusIn(el, selector) {
  const target = /** @type {HTMLElement | null} */ (
    el.querySelector('[data-autofocus]') ?? el.querySelector(selector)
  );
  target?.focus({ preventScroll: true });
}

/** Dialogs: first form control, else leave focus on the dialog itself (never the close button). @param {HTMLElement | null} el */
export const focusInitialField = (el) => {
  if (el) focusIn(el, FIELDS);
};

/** Popovers: first focusable element. @param {HTMLElement | null} el */
export const focusInitialAny = (el) => {
  if (el) focusIn(el, ANY);
};
