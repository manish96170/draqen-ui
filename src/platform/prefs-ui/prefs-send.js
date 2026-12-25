// One save attempt of the prefs client: PATCH with `expected_version`; on 409 the caller refetches and the patch is
// sent once more, minus keys that became locked meanwhile. Pure functions over injected callbacks.

/** @typedef {Map<string, { value: unknown, rev: number }>} Batch */
const newKey = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * One idempotency key per logical save: the same body sent again (the outcome of the first try is unknown, e.g. a
 * network error) reuses its key so the server replays instead of applying twice; a settled save releases it.
 */
export function createKeyring() {
  /** @type {{ body: string, key: string } | null} */
  let held = null;
  return {
    /** @param {unknown} body */
    keyFor(body) {
      const fp = JSON.stringify(body);
      if (held?.body !== fp) held = { body: fp, key: newKey() };
      return held.key;
    },
    release() {
      held = null;
    },
  };
}

/** A response from the server settles the save for good; no response (network, 5xx) leaves the outcome unknown. @param {unknown} e */
const definite = (e) => {
  const status = /** @type {any} */ (e)?.status;
  return typeof status === 'number' && status >= 400 && status < 500;
};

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
 *   keys: ReturnType<typeof createKeyring>, reload: () => Promise<import('./prefs-model.js').PrefsView | null> }} o
 * @returns {Promise<{ view?: import('./prefs-model.js').PrefsView, error?: unknown, locked: string[] }>}
 */
export async function sendWithRetry({ adapter, batch, version, keys, reload }) {
  const save = async () => {
    const body = bodyOf(batch, version());
    try {
      const view = await adapter.save(body, { idempotencyKey: keys.keyFor(body) });
      keys.release();
      return view;
    } catch (e) {
      if (definite(e)) keys.release();
      throw e;
    }
  };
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
