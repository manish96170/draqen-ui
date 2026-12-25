// Pending edits of the prefs client: one entry per key (the newest value wins, older waiters stay attached),
// and the snapshot the UI reads (saved view with the pending edits laid over it). Pure, no React.

/** @typedef {{ ok: boolean, code?: string, keys?: string[], error?: unknown }} SetResult */
/** @typedef {{ value: unknown, rev: number, waiters: ((r: SetResult) => void)[] }} Edit */
/** @typedef {import('./prefs-model.js').PrefsView} PrefsView */
/**
 * @typedef {{ status: 'idle' | 'loading' | 'ready' | 'error', values: Record<string, any>, effective: Record<string, any>,
 *   sources: Record<string, string>, locked: string[], version: number, pending: string[] }} PrefsSnapshot
 */

/** @param {Map<string, Edit>} edits @param {string} key @param {{ value: unknown, rev: number, done: (r: SetResult) => void }} next */
export function edit(edits, key, { value, rev, done }) {
  edits.set(key, { value, rev, waiters: [...(edits.get(key)?.waiters ?? []), done] });
}

/** One callback per key; resolves once with the first failure, or ok. @param {number} n @param {(r: SetResult) => void} resolve */
export function joined(n, resolve) {
  /** @type {SetResult[]} */
  const seen = [];
  return (/** @type {SetResult} */ r) => {
    seen.push(r);
    if (seen.length !== n) return;
    const bad = seen.find((s) => !s.ok);
    resolve(bad ? { ...bad, keys: seen.flatMap((s) => s.keys ?? []) } : { ok: true });
  };
}

/** Everything pending, with the revision it was claimed at. @param {Map<string, Edit>} edits @returns {Map<string, { value: unknown, rev: number }>} */
export const claimBatch = (edits) =>
  new Map([...edits].map(([k, e]) => [k, { value: e.value, rev: e.rev }]));

/** @param {PrefsView | null} saved @param {Map<string, Edit>} edits @param {PrefsSnapshot['status']} status @returns {PrefsSnapshot} */
export function buildSnapshot(saved, edits, status) {
  const values = { ...saved?.values };
  const effective = { ...saved?.effective };
  const sources = { ...saved?.sources };
  for (const [k, e] of edits) {
    values[k] = e.value;
    if (e.value !== null) {
      effective[k] = e.value;
      sources[k] = 'user';
    }
  }
  return {
    status,
    values,
    effective,
    sources,
    locked: saved?.locked ?? [],
    version: saved?.version ?? 0,
    pending: [...edits.keys()],
  };
}
