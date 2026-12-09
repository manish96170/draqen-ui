// Table-driven router core (F26 9.4, U04). No React, no window.location unless the history is a browser
// history. Routes come from the feature registry. A navigation resolves like this: parse, match, guard,
// load the page chunk (one retry; the previous page stays visible meanwhile; a failure commits the location
// with status `chunk_failed`), commit to history, publish
// state, emit one `draqen:navigate`-shaped event. Host-driven navigation (the `route` attribute) never emits.
import { createChunkLoader } from './chunks.js';
import { normalizeBasePath, parseBasePath } from './history.js';
import { authErrorOf, evaluateGuard } from './guards.js';
import { compileRoutes, matchPath, parseTo } from './match.js';
import { locationOf, recordVia, sameLocation, START, titleOf, warmChunks } from './state.js';

/** @typedef {import('../features/defineFeature.js').RouteDef} RouteDef */
/** @typedef {import('./history.js').History} History */
/** @typedef {import('./guards.js').GuardContext} GuardContext */
/** @typedef {{ path: string, search: string, hash: string, routeId: string | null, params: Record<string, string>,
 *   status: 'idle' | 'chunk_failed' | import('./guards.js').Status, Page: Function | null, pending: boolean,
 *   title: string }} RouterState */
/** @typedef {{ path: string, fullPath: string, replace: boolean, routeId: string | null, title: string }} NavigateDetail */
/** @typedef {'push' | 'replace' | 'host' | 'pop' | 'init'} Via */
/** @typedef {{ routes?: readonly RouteDef[], history: History, basePath?: string,
 *   guardContext?: () => GuardContext, emit?: (detail: NavigateDetail) => void,
 *   onAuthError?: (e: { code: string, status: number, retryable: boolean }) => void,
 *   onError?: (e: { code: string, routeId: string | null, error: unknown }) => void,
 *   t?: (key: string) => string, retryDelay?: number }} RouterOptions */

const PENDING_MS = 300;

export class Router {
  #o;
  #base;
  #compiled;
  #load;
  #state = START;
  #ticket = 0;
  #disposed = false;
  #warmed = new Set(/** @type {string[]} */ ([]));
  #listeners = new Set(/** @type {(() => void)[]} */ ([]));
  /** @type {(() => void) | null} */ #unlisten = null;

  /** @param {RouterOptions} options */
  constructor(options) {
    this.#o = options;
    this.#base = normalizeBasePath(options.basePath);
    if (parseBasePath(options.basePath) === null)
      console.warn(`[draqen] ignored base-path "${options.basePath}": use a path like "/app"`);
    this.#compiled = compileRoutes(options.routes ?? []);
    this.#load = createChunkLoader(options.retryDelay);
  }

  getState = () => this.#state;
  /** @param {() => void} fn */
  subscribe = (fn) => {
    this.#listeners.add(fn);
    return () => void this.#listeners.delete(fn);
  };
  /** @param {string} to */
  href = (to) => this.#base + to;

  /** `base-path` changed after boot: new links and events use it at once and the address bar is rewritten. @param {string} [basePath] */
  setBasePath(basePath = '') {
    const next = normalizeBasePath(basePath);
    if (next === this.#base) return;
    this.#base = next;
    this.#o.history.setBase?.(next);
    if (this.#state.status !== 'idle') this.#o.history.replace(locationOf(this.#state));
  }
  back = () => this.#o.history.back();
  forward = () => this.#o.history.forward();
  /** @param {-1 | 1} delta */
  canGo = (delta) => this.#o.history.canGo(delta);

  /** Starts from a location (the `route` attribute, else the history location), without emitting. @param {string} [initial] */
  start(initial) {
    this.#unlisten ??= this.#o.history.listen((to) => void this.#go(to, 'pop'));
    return this.#go(initial ?? this.#o.history.get(), 'init');
  }

  /** Internal navigation; emits exactly one event. @param {string} to @param {{ replace?: boolean }} [opts] */
  navigate = (to, opts = {}) => this.#go(to, opts.replace ? 'replace' : 'push');

  /** The host moved the route: no event, and a no-op when it equals the current path (echo guard). @param {string} to */
  setHost = (to) => this.#go(to, 'host');

  /** The session or permissions changed: run the guards again for the current location. */
  revalidate = () => this.#again();

  /** Registry changed (dev features arrive late): re-resolve the current location. @param {readonly RouteDef[]} routes */
  setRoutes(routes) {
    this.#compiled = compileRoutes(routes);
    this.#warmed.clear();
    return this.#again();
  }

  #again() {
    return this.#state.status === 'idle'
      ? Promise.resolve(false)
      : this.#go(locationOf(this.#state), 'init');
  }

  dispose = () => {
    this.#disposed = true;
    this.#ticket += 1;
    this.#unlisten?.();
    this.#unlisten = null;
    this.#listeners.clear();
  };

  /** Warms a route (chunk, then data) without navigating: hover, focus, touchstart. Never throws. @param {string} to */
  async prefetch(to) {
    if (this.#disposed) return;
    const parsed = parseTo(to);
    const hit = parsed && matchPath(this.#compiled, parsed.path);
    if (!hit || this.#decide(hit.route).status !== 'ok') return;
    const key = parsed.path + parsed.search;
    try {
      await this.#load(hit.route);
      if (this.#disposed || this.#warmed.has(key)) return;
      this.#warmed.add(key);
      await hit.route.prefetch?.data?.(hit.params, { search: parsed.search });
    } catch {
      this.#warmed.delete(key);
    }
  }

  /** @param {RouteDef | undefined} route */
  #decide(route) {
    return evaluateGuard(route, (this.#o.guardContext ?? (() => ({})))());
  }

  /** @param {Partial<RouterState>} patch */
  #publish(patch) {
    this.#state = { ...this.#state, ...patch };
    for (const fn of [...this.#listeners]) fn();
  }

  /** @param {string} to @param {Via} via @returns {Promise<boolean>} true when the page was committed (false: superseded, or its chunk failed) */
  async #go(to, via) {
    const parsed = parseTo(to);
    if (!parsed) {
      console.warn(
        `[draqen] ignored navigation to "${String(to).slice(0, 80)}": paths start with "/"`,
      );
      return false;
    }
    if (via === 'host' && sameLocation(parsed, this.#state)) return false;
    const mine = ++this.#ticket;
    const hit = matchPath(this.#compiled, parsed.path);
    const decision = this.#decide(hit?.route);
    const page = await this.#page(hit?.route, decision.status, mine);
    if (mine !== this.#ticket || this.#disposed) return false;
    // A page whose chunk cannot load is still the location: the outlet shows a fallback with Reload.
    const status = page ? decision.status : 'chunk_failed';
    this.#commit({ ...parsed, hit, status, Page: page?.Page ?? null, via });
    return page !== null;
  }

  /** @param {RouteDef | undefined} route @param {string} status @param {number} mine
   * @returns {Promise<{ Page: Function | null } | null>} null when the chunk could not be loaded */
  async #page(route, status, mine) {
    if (!route || status !== 'ok') return { Page: null };
    const timer = setTimeout(
      () => mine === this.#ticket && this.#publish({ pending: true }),
      PENDING_MS,
    );
    try {
      return { Page: await this.#load(route) };
    } catch (error) {
      if (mine === this.#ticket) {
        this.#publish({ pending: false });
        this.#o.onError?.({ code: 'chunk_load_failed', routeId: route.id, error });
      }
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /** @param {{ path: string, search: string, hash: string, hit: { route: RouteDef, params: Record<string, string> } | null,
   *   status: RouterState['status'], Page: Function | null, via: Via }} c */
  #commit({ path, search, hash, hit, status, Page, via }) {
    const loc = path + search + hash;
    recordVia(this.#o.history, via, loc);
    const params = hit?.params ?? {};
    const title = titleOf(hit?.route, params, this.#o.t);
    const routeId = hit?.route.id ?? null;
    this.#publish({ path, search, hash, routeId, params, status, Page, pending: false, title });
    this.#announce({ via, loc, routeId, title, status });
    if (Page) warmChunks(hit?.route);
  }

  /** The host bridge: auth errors for session and membership, one event per internal transition. @param {{ via: Via, loc: string, routeId: string | null, title: string, status: RouterState['status'] }} c */
  #announce({ via, loc, routeId, title, status }) {
    const authError = authErrorOf(/** @type {any} */ (status));
    if (authError) this.#o.onAuthError?.(authError);
    if (via === 'host' || via === 'init') return;
    this.#o.emit?.({
      path: loc,
      fullPath: this.#base + loc,
      replace: via === 'replace',
      routeId,
      title,
    });
  }
}

/** @param {RouterOptions} options */
export const createRouter = (options) => new Router(options);
