// axe-core on a rendered element (jsdom has no layout, so the colour-contrast rule is off; check:contrast
// covers the token pairs).
import axe from 'axe-core';

/** @param {Element} el @returns {Promise<string[]>} ids of the violated rules */
export async function axeViolations(el) {
  const result = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes[0]?.html ?? ''}`);
}
