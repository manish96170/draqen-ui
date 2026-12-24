/** Merges two sets of event handlers; where both define one, both run (own first). @param {Record<string, any>} own @param {Record<string, any>} extra */
export function chainHandlers(own, extra) {
  const out = { ...extra };
  for (const [name, fn] of Object.entries(own)) {
    const other = extra[name];
    out[name] = other
      ? (/** @type {any[]} */ ...args) => {
          fn(...args);
          other(...args);
        }
      : fn;
  }
  return out;
}
