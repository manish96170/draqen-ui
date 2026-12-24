// Pure writes for the sidebar layout: each returns a complete `shell_layout` v1 object (or null to reset).
import { moveItem } from '@/platform/dnd/index.js';
import { orderWithLocks } from './order.js';

/** @typedef {import('./resolve.js').Layout} Layout */
/** @typedef {import('./resolve.js').ResolvedSection} ResolvedSection */

/** First write seeds the section order from `peers` so editing one section does not move it. @param {Layout} layout @param {string} id @param {Record<string, unknown>} patch @param {readonly string[]} [peers] @returns {NonNullable<Layout>} */
function withSection(layout, id, patch, peers = []) {
  const sections = [...(layout?.sidebar?.sections ?? [])];
  if (!sections.length) for (const p of peers) sections.push({ id: p });
  const at = sections.findIndex((s) => s?.id === id);
  if (at < 0) sections.push({ id, ...patch });
  else sections[at] = { ...sections[at], ...patch };
  return { ...layout, v: 1, sidebar: { ...layout?.sidebar, sections } };
}

/** Ids of the items the user may move: everything not locked, in display order. @param {ResolvedSection} section */
export const movableIds = (section) => section.items.filter((i) => !i.locked).map((i) => i.id);

/**
 * Move `id` to `to` among the movable items of a section. Locked items keep their slots and a locked id never moves.
 * @param {Layout} layout @param {ResolvedSection} section @param {string} id @param {number} to
 * @returns {Layout}
 */
export function moveInSection(layout, section, id, to) {
  const free = movableIds(section);
  const from = free.indexOf(id);
  if (from < 0) return layout;
  const locked = new Set(section.items.filter((i) => i.locked).map((i) => i.id));
  const order = orderWithLocks(
    section.items.map((i) => i.id),
    moveItem(free, from, to),
    locked,
  );
  return withSection(layout, section.id, { items: order }, section.peers);
}

/** Hide or show one item. Locked items cannot be hidden. @param {Layout} layout @param {ResolvedSection} section @param {string} id @param {boolean} hidden @returns {Layout} */
export function setItemHidden(layout, section, id, hidden) {
  const item = section.items.find((i) => i.id === id);
  if (!item || item.locked) return layout;
  const rest = section.items.filter((i) => i.hidden && i.id !== id).map((i) => i.id);
  return withSection(
    layout,
    section.id,
    { hidden_items: hidden ? [...rest, id] : rest },
    section.peers,
  );
}

/** "Reset to default" sends `shell_layout: null`. @returns {null} */
export const resetLayout = () => null;
