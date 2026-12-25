/** Fills `{{name}}` merge fields from `ctx`; unknown fields stay visible. @param {string} text @param {Record<string, string>} ctx */
export const mergeFields = (text, ctx) =>
  text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => ctx[k] ?? m);
