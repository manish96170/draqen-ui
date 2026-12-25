// One save attempt of the prefs client: PATCH with `expected_version`; on 409 the caller refetches and the patch is
// sent once more, minus keys that became locked meanwhile. Pure functions over injected callbacks.

/** @typedef {Map<string, { value: unknown, rev: number }>} Batch */
const newKey = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** @param {unknown} e @returns {string} the code a failed save is reported with */
export function codeOf(e) {
  const x = /** @type {any} */ (e);
  if (x?.fields && Object.values(x.fields).includes('setting_locked')) return 'setting_locked';
  return typeof x?.code === 'string' ? x.code : 'save_failed';
}

/** @param {Batch} batch @param {number | undefined} version */
export const bodyOf = (batch, version) => ({
  ...Object.fromEntries([...batch].map(([k, b]) => [k, b.value])),
  expected_version: version,
});

/**
 * @param {{ adapter: import('./prefs-client.js').PrefsAdapter, batch: Batch, version: () => number | undefined,
 *   reload: () => Promise<import('./prefs-model.js').PrefsView | null> }} o
 * @returns {Promise<{ view?: import('./prefs-model.js').PrefsView, error?: unknown, locked: string[] }>}
 */
export async function sendWithRetry({ adapter, batch, version, reload }) {
  const save = () => adapter.save(bodyOf(batch, version()), { idempotencyKey: newKey() });
  try {
    return { view: await save(), locked: [] };
  } catch (error) {
    if (/** @type {any} */ (error)?.status !== 409) return { error, locked: [] };
    const fresh = await reload();
    if (!fresh) return { error, locked: [] };
    const locked = [...batch.keys()].filter((k) => fresh.locked.includes(k));
    for (const k of locked) batch.delete(k);
    if (!batch.size) return { locked };
    try {
      return { view: await save(), locked };
    } catch (again) {
      return { error: again, locked };
    }
  }
}
