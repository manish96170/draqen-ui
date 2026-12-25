// Client of `GET/PATCH /v1/me/prefs` (F26 9.10). The transport is an injected adapter:
//   { load(): Promise<PrefsView>, save(body, { idempotencyKey }): Promise<PrefsView> }
// `set(patch)` applies at once (optimistic) and coalesces edits into one PATCH after `delay` ms. Saves run one after
// another with `expected_version`; a 409 refetches and retries once. Locked keys are refused locally. A failed save
// removes only the edits it carried (a newer edit of the same key stays and is sent next). Events carry key names
// and the failed patch (for Retry); values are never logged.
import { buildSnapshot, claimBatch, edit, joined } from './prefs-edits.js';
import { isValidPref } from './prefs-model.js';
import { codeOf, createKeyring, sendWithRetry } from './prefs-send.js';

/** @typedef {import('./prefs-model.js').PrefsView} PrefsView */
/** @typedef {import('./prefs-edits.js').SetResult} SetResult */
/** @typedef {import('./prefs-send.js').Batch} Batch */
/** @typedef {{ durable?: boolean, load(): Promise<PrefsView>, save(body: Record<string, any>, o: { idempotencyKey: string }): Promise<PrefsView> }} PrefsAdapter */
/** @typedef {{ type: 'saved' | 'failed', keys: string[], patch?: Record<string, unknown>, base?: Record<string, unknown>, code?: string }} PrefsEvent */
export const SAVE_DELAY_MS = 400;

export class PrefsClient {
  /** @type {PrefsAdapter} */ #adapter;
  #delay;
  #keys = createKeyring();
  /** @type {PrefsView | null} */ #saved = null;
  /** @type {import('./prefs-edits.js').PrefsSnapshot['status']} */ #status = 'idle';
  #rev = 0;
  /** @type {Map<string, import('./prefs-edits.js').Edit>} */ #edits = new Map();
  /** @type {ReturnType<typeof setTimeout> | undefined} */ #timer;
  #chain = Promise.resolve();
  #listeners = new Set(/** @type {(() => void)[]} */ ([]));
  #handlers = new Set(/** @type {((e: PrefsEvent) => void)[]} */ ([]));
  #snap = buildSnapshot(null, this.#edits, 'idle');

  /** @param {PrefsAdapter} adapter @param {{ delay?: number }} [o] */
  constructor(adapter, { delay = SAVE_DELAY_MS } = {}) {
    this.#adapter = adapter;
    this.#delay = delay;
  }

  getSnapshot = () => this.#snap;
  subscribe = (/** @type {() => void} */ fn) => (
    this.#listeners.add(fn), () => void this.#listeners.delete(fn)
  );
  on = (/** @type {(e: PrefsEvent) => void} */ fn) => (
    this.#handlers.add(fn), () => void this.#handlers.delete(fn)
  );

  #publish() {
    this.#snap = buildSnapshot(this.#saved, this.#edits, this.#status);
    for (const l of [...this.#listeners]) l();
  }

  /** Fetches the view; an older view never replaces a newer one. @returns {Promise<PrefsView | null>} */
  load = async () => {
    if (!this.#saved) (this.#status = 'loading'), this.#publish();
    try {
      const view = await this.#adapter.load();
      if (!this.#saved || view.version >= this.#saved.version) this.#saved = view;
      this.#status = 'ready';
    } catch {
      this.#status = this.#saved ? 'ready' : 'error';
    }
    this.#publish();
    return this.#status === 'ready' ? this.#saved : null;
  };

  /** Settles the edits a batch carried; newer edits of the same key stay. @param {Batch} batch @param {SetResult} result @returns {string[]} */
  #settle(batch, result) {
    /** @type {string[]} */ const keys = [];
    for (const [k, b] of batch) {
      const e = this.#edits.get(k);
      if (!e || e.rev !== b.rev) continue;
      this.#edits.delete(k);
      for (const w of e.waiters) w({ ...result, keys: [k] });
      keys.push(k);
    }
    return keys;
  }

  /** Only the keys this batch still owned are reported: a newer edit of a key is not part of the failure. @param {Batch} batch @param {string} code */
  #reject(batch, code) {
    const keys = this.#settle(batch, { ok: false, code });
    this.#publish();
    if (!keys.length) return;
    const patch = Object.fromEntries(keys.map((k) => [k, batch.get(k)?.value]));
    const base = Object.fromEntries(keys.map((k) => [k, this.#snap.values[k] ?? null]));
    for (const h of this.#handlers) h({ type: 'failed', keys, patch, base, code });
  }

  /**
   * Sends a failed patch again, minus keys that changed since the failure (the user moved on, or a newer edit is
   * pending): `base` holds each key's value when it failed.
   * @param {PrefsEvent} failure @returns {Promise<SetResult>}
   */
  retry = (failure) => {
    const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) =>
      JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const patch = Object.fromEntries(
      Object.entries(failure.patch ?? {}).filter(
        ([k]) =>
          !this.#edits.has(k) && same(this.#snap.values[k], failure.base ? failure.base[k] : null),
      ),
    );
    return Object.keys(patch).length
      ? this.set(patch, { immediate: true })
      : Promise.resolve({ ok: true });
  };

  get durable() {
    return this.#adapter.durable === true;
  }

  async #drain() {
    const batch = claimBatch(this.#edits);
    if (!this.#saved || !batch.size) return;
    const all = new Map(batch);
    const out = await sendWithRetry({
      adapter: this.#adapter,
      batch,
      version: () => this.#saved?.version,
      keys: this.#keys,
      reload: this.load,
    });
    const gone = new Map([...all].filter(([k]) => out.locked.includes(k)));
    if (gone.size) this.#reject(gone, 'setting_locked');
    if (out.view) {
      // A response that arrives after a newer view was installed (by load()) never moves the state back.
      if (!this.#saved || out.view.version >= this.#saved.version) this.#saved = out.view;
      const keys = this.#settle(batch, { ok: true });
      this.#publish();
      if (keys.length) for (const h of this.#handlers) h({ type: 'saved', keys });
    } else if (batch.size) {
      this.#reject(batch, codeOf(out.error));
      void this.load();
    }
  }

  flush = () => {
    clearTimeout(this.#timer);
    this.#chain = this.#chain.then(() => this.#drain()).catch(() => {});
    return this.#chain;
  };

  /** @param {Record<string, unknown>} patch @returns {string | null} */
  #refusal(patch) {
    if (!this.#saved) return 'not_loaded';
    if (Object.keys(patch).some((k) => this.#saved?.locked.includes(k))) return 'setting_locked';
    return Object.entries(patch).every(([k, v]) => isValidPref(k, v)) ? null : 'invalid_value';
  }

  /**
   * Optimistic apply; resolves when every key is saved or rolled back. `null` resets a key to the inherited value.
   * @param {Record<string, unknown>} patch @param {{ immediate?: boolean }} [opts] @returns {Promise<SetResult>}
   */
  set = (patch, { immediate = false } = {}) => {
    const code = this.#refusal(patch);
    if (code) return Promise.resolve({ ok: false, code, keys: Object.keys(patch) });
    const entries = Object.entries(patch).filter(
      ([k, v]) => JSON.stringify(this.#snap.values[k] ?? null) !== JSON.stringify(v),
    );
    if (!entries.length) return Promise.resolve({ ok: true });
    return new Promise((resolve) => {
      const done = joined(entries.length, resolve);
      for (const [k, v] of entries) edit(this.#edits, k, { value: v, rev: ++this.#rev, done });
      this.#publish();
      clearTimeout(this.#timer);
      if (immediate) void this.flush();
      else this.#timer = setTimeout(() => void this.flush(), this.#delay);
    });
  };

  dispose() {
    clearTimeout(this.#timer);
    this.#listeners.clear();
    this.#handlers.clear();
  }
}

/** @param {PrefsAdapter} adapter @param {{ delay?: number }} [options] */
export const createPrefsClient = (adapter, options) => new PrefsClient(adapter, options);
