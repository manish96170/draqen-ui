// React Aria Components drops attributes it does not know (aria-busy, aria-keyshortcuts). This ref callback
// writes them on the element and merges with a caller's ref (function or object).

/** @param {Record<string, string | undefined>} attrs @param {import('react').Ref<any>} [outer] @returns {(el: HTMLElement | null) => void} */
export function withDomAttrs(attrs, outer) {
  return (el) => {
    if (el) {
      for (const [name, value] of Object.entries(attrs)) {
        if (value === undefined) el.removeAttribute(name);
        else el.setAttribute(name, value);
      }
    }
    if (typeof outer === 'function') outer(el);
    else if (outer) /** @type {{ current: any }} */ (outer).current = el;
  };
}
