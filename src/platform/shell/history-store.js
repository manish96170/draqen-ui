// Navigation history of the shell (F26 9.8.3). A stack of the locations visited in this session (max 100) with an
// index, back/forward that navigate without pushing, and the recently opened issues (kv.recents: 50, deduped,
// newest first). Pure, no React. A failing kv never breaks navigation: recents stay in memory.
export const MAX_STACK = 100;
export const MAX_RECENTS = 50;
export const ISSUE_ROUTE_ID = 'issue.detail';
export const RECENTS_KEY = 'recents';

/** @typedef {{ path: string, title: string, at: number }} Entry */
/** @typedef {{ stack: readonly Entry[], index: number, recents: readonly Entry[], canBack: boolean, canForward: boolean }} HistorySnapshot */
/** @typedef {{ get(key: string): unknown | Promise<unknown>, set(key: string, value: unknown): void | Promise<void> }} Kv */

// TODO(F26-U11 follow-up): memory-only until the engine host exposes the `kv` store over RPC; then pass that adapter.
/** @returns {Kv} */
export function createMemoryKv() {
  const map = new Map();
  return { get: (key) => map.get(key), set: (key, value) => void map.set(key, value) };
}

/** Newest first, one entry per path, at most `max`. @param {readonly Entry[]} list @param {number} max @returns {Entry[]} */
export function dedupeRecents(list, max = MAX_RECENTS) {
  const seen = new Set();
  return list
    .filter((e) => !seen.has(e.path) && seen.add(e.path))
    .sort((a, b) => b.at - a.at)
    .slice(0, max);
}

/** @param {unknown} raw @returns {Entry[]} */
const validEntries = (raw) =>
  Array.isArray(raw)
    ? raw
        .filter((e) => e && typeof e.path === 'string' && Number.isFinite(e.at))
        .map((e) => ({ path: e.path, title: String(e.title ?? ''), at: e.at }))
    : [];

/** @typedef {Pick<ReturnType<typeof import('@/platform/router/router.js').createRouter>, 'getState' | 'subscribe' | 'navigate'>} RouterLike */

export class HistoryStore {
  #router;
  #kv;
  #now;
  #max;
  #maxRecents;
  /** @type {Entry[]} */ #stack = [];
  #index = -1;
  /** @type {Entry[]} */ #recents = [];
  #last = '';
  /** @type {string | null} location a back/forward in flight is heading for */
  #target = null;
  #listeners = new Set(/** @type {(() => void)[]} */ ([]));
  /** @type {HistorySnapshot} */ #snap = {
    stack: [],
    index: -1,
    recents: [],
    canBack: false,
    canForward: false,
  };

  /** @param {{ router: RouterLike, kv?: Kv, now?: () => number, max?: number, maxRecents?: number }} o */
  constructor({
    router,
    kv = createMemoryKv(),
    now = Date.now,
    max = MAX_STACK,
    maxRecents = MAX_RECENTS,
  }) {
    this.#router = router;
    this.#kv = kv;
    this.#now = now;
    this.#max = max;
    this.#maxRecents = maxRecents;
  }

  getSnapshot = () => this.#snap;
  /** @param {() => void} fn */
  subscribe = (fn) => (this.#listeners.add(fn), () => void this.#listeners.delete(fn));
  back = () => this.#go(-1);
  forward = () => this.#go(1);
  /** @param {number} i stack position */
  goTo = (i) => this.#go(i - this.#index);

  /** Starts recording; returns the stop function. */
  start() {
    const off = this.#router.subscribe(this.#onState);
    this.#onState();
    void this.#load();
    return off;
  }

  #publish() {
    const [stack, index] = [this.#stack, this.#index];
    this.#snap = {
      stack,
      index,
      recents: this.#recents,
      canBack: index > 0,
      canForward: index >= 0 && index < stack.length - 1,
    };
    for (const fn of [...this.#listeners]) fn();
  }

  #onState = () => {
    const s = this.#router.getState();
    if (s.status === 'idle') return;
    const path = s.path + s.search + s.hash;
    if (this.#target !== null && path !== this.#target) return;
    const title = s.title || s.path;
    if (this.#stack[this.#index]?.path === path)
      this.#stack = this.#stack.map((e, i) => (i === this.#index ? { ...e, title } : e));
    else {
      this.#stack = [
        ...this.#stack.slice(0, this.#index + 1),
        { path, title, at: this.#now() },
      ].slice(-this.#max);
      this.#index = this.#stack.length - 1;
    }
    if (path !== this.#last && s.status === 'ok' && s.routeId === ISSUE_ROUTE_ID)
      this.#remember({ path: s.path, title, at: this.#now() });
    this.#last = path;
    this.#publish();
  };

  /** @param {Entry} entry */
  #remember(entry) {
    this.#recents = dedupeRecents([entry, ...this.#recents], this.#maxRecents);
    void this.#save();
  }

  async #save() {
    try {
      await this.#kv.set(RECENTS_KEY, this.#recents);
    } catch {
      // kv unavailable: recents live on in memory
    }
  }

  async #load() {
    try {
      const saved = validEntries(await this.#kv.get(RECENTS_KEY));
      this.#recents = dedupeRecents([...this.#recents, ...saved], this.#maxRecents);
      this.#publish();
    } catch {
      // kv unavailable: start with what this session has seen
    }
  }

  /** Moves along the stack without adding an entry. @param {number} delta @returns {Promise<boolean>} */
  async #go(delta) {
    const target = this.#stack[this.#index + delta];
    if (!target || delta === 0) return false;
    const [from, to] = [this.#index, this.#index + delta];
    this.#index = to;
    this.#target = target.path;
    this.#publish();
    let ok = false;
    try {
      ok = await this.#router.navigate(target.path, { replace: false });
    } finally {
      this.#target = null;
    }
    const s = this.#router.getState();
    // A page whose chunk failed is still the committed location; only a superseded or refused navigation reverts.
    if (!ok && this.#index === to && s.path + s.search + s.hash !== target.path) {
      this.#index = from;
      this.#publish();
    }
    return ok;
  }
}

/** @param {ConstructorParameters<typeof HistoryStore>[0]} options */
export const createHistoryStore = (options) => new HistoryStore(options);
