// Ordering helpers for the sidebar (F26 9.8.2). Pure, no React.

/**
 * `ids` reordered so the ids named in `pref` come first (in that order); the rest keep their order after them.
 * Ids in `pref` that are not in `ids` are ignored.
 * @param {readonly string[]} ids
 * @param {readonly string[]} pref
 * @returns {string[]}
 */
export function orderBy(ids, pref) {
  const known = new Set(ids);
  const chosen = [...new Set(pref)].filter((id) => known.has(id));
  const taken = new Set(chosen);
  return [...chosen, ...ids.filter((id) => !taken.has(id))];
}

/**
 * Like `orderBy`, but locked ids keep their position in `base`; only the free slots take the preferred order.
 * @param {readonly string[]} base default order
 * @param {readonly string[]} pref preferred order of the movable ids
 * @param {ReadonlySet<string>} locked
 * @returns {string[]}
 */
export function orderWithLocks(base, pref, locked) {
  const queue = orderBy(
    base.filter((id) => !locked.has(id)),
    pref,
  );
  return base.map((id) => (locked.has(id) ? id : /** @type {string} */ (queue.shift())));
}
