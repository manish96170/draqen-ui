// Arrow-key focus movement inside a list of links or buttons (one tab stop, like a listbox without the role).

/** @param {import('react').KeyboardEvent<HTMLElement>} e */
export function moveFocus(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
  const items = /** @type {HTMLElement[]} */ ([
    ...e.currentTarget.querySelectorAll('a[href], button'),
  ]);
  const at = items.indexOf(/** @type {HTMLElement} */ (e.target));
  const to = {
    ArrowDown: Math.min(at + 1, items.length - 1),
    ArrowUp: Math.max(at - 1, 0),
    Home: 0,
    End: items.length - 1,
  }[/** @type {'ArrowDown'} */ (e.key)];
  if (to === undefined || at < 0) return;
  e.preventDefault();
  for (const [i, el] of items.entries()) el.tabIndex = i === to ? 0 : -1;
  items[to].focus();
}
