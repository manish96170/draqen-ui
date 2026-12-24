// Engine host (F26-U11): creates the engine worker (same-origin, or through a blob wrapper when the script is on
// another origin), speaks RPC to it, restarts it after a crash (3 times, exponential backoff) and then falls back
// to server-only mode with a "reduced mode" banner. A worker the page cannot start (CSP) goes to server-only at once.
import { createRpc, RpcError } from './rpc.js';

export const REDUCED_MODE_BANNER_KEY = 'shell.banner.reduced_mode.label';
export const MAX_RESTARTS = 3;

/** Cross-origin scripts cannot be a Worker URL: a same-origin blob module imports them. @param {string|URL} url @param {string} [base] */
export function createEngineWorker(url, base = globalThis.location?.href ?? '') {
  const abs = new URL(String(url), base);
  if (abs.origin === new URL(base).origin) return new Worker(abs.href, { type: 'module' });
  const blob = new Blob([`import ${JSON.stringify(abs.href)};`], { type: 'text/javascript' });
  const wrapper = URL.createObjectURL(blob);
  let worker;
  try {
    worker = new Worker(wrapper, { type: 'module' });
  } catch (err) {
    URL.revokeObjectURL(wrapper);
    throw err;
  }
  // Keep the blob alive until the worker has loaded it (first message or error), then release it.
  const revoke = () => URL.revokeObjectURL(wrapper);
  worker.addEventListener('message', revoke, { once: true });
  worker.addEventListener('error', revoke, { once: true });
  return worker;
}

const defaultUrl = () => new URL('./engine/worker.js', import.meta.url);

/**
 * @typedef {{createWorker?: (url: string|URL) => Worker, url?: string|URL, maxRestarts?: number,
 *   backoffMs?: number, readyTimeoutMs?: number, stableMs?: number, onChange?: (s: object) => void}} EngineHostOptions
 */

class EngineHost {
  /** @param {EngineHostOptions} opts */
  constructor(opts) {
    this.createWorker = opts.createWorker ?? createEngineWorker;
    this.url = opts.url ?? defaultUrl();
    this.onChange = opts.onChange ?? (() => {});
    this.maxRestarts = opts.maxRestarts ?? MAX_RESTARTS;
    this.backoffMs = opts.backoffMs ?? 250;
    this.stableMs = opts.stableMs ?? 60000;
    this.readyTimeoutMs = opts.readyTimeoutMs ?? 10000;
    this.info = { mode: 'worker', reason: null, restarts: 0, ready: false, banner: null };
    /** @type {Map<string, (p: any) => any>} */
    this.handlers = new Map();
    /** @type {Record<string, any>} */
    this.timers = { ready: 0, backoff: 0, stable: 0 };
    /** @type {Worker|null} */
    this.worker = null;
    /** @type {ReturnType<typeof createRpc>|null} */
    this.rpc = null;
    this.stopped = false;
    this.everReady = false;
    /** @type {Array<(ok: boolean) => void>} */
    this.waiters = [];
    this.spawn();
  }

  get state() {
    return { ...this.info };
  }

  emit() {
    this.onChange({ ...this.info });
  }

  clearTimers() {
    for (const k of Object.keys(this.timers)) clearTimeout(this.timers[k]);
  }

  /** @param {boolean} ok */
  settleWaiters(ok) {
    for (const w of this.waiters) w(ok);
    this.waiters = [];
  }

  /** @param {Error} error */
  teardown(error) {
    this.rpc?.close(error);
    this.rpc = null;
    this.worker?.terminate?.();
    this.worker = null;
    this.info.ready = false;
  }

  /** @param {string} reason */
  serverOnly(reason) {
    this.clearTimers();
    this.teardown(new RpcError('engine is in server-only mode', 'server_only'));
    Object.assign(this.info, { mode: 'server_only', reason, banner: REDUCED_MODE_BANNER_KEY });
    this.settleWaiters(false);
    this.emit();
  }

  /** @param {string} reason */
  crash(reason) {
    if (this.stopped || this.info.mode === 'server_only') return;
    this.clearTimers();
    this.teardown(new RpcError(`engine crashed (${reason})`, 'crashed'));
    if (this.info.restarts >= this.maxRestarts) return this.serverOnly('crash_limit');
    this.timers.backoff = setTimeout(() => this.spawn(), this.backoffMs * 2 ** this.info.restarts);
    this.info.restarts += 1;
    this.emit();
  }

  onReady() {
    this.everReady = true;
    this.info.ready = true;
    clearTimeout(this.timers.ready);
    this.timers.stable = setTimeout(() => {
      this.info.restarts = 0;
      this.emit();
    }, this.stableMs);
    this.settleWaiters(true);
    this.emit();
  }

  /** @param {*} ev */
  onError(ev) {
    ev?.preventDefault?.();
    // Failing before the first ready signal means the script could not be loaded at all (blocked by CSP).
    // Any other early failure (bad URL, syntax error in the worker) looks the same and is treated the same.
    if (!this.everReady && this.info.restarts === 0) this.serverOnly('worker_blocked');
    else this.crash('error');
  }

  spawn() {
    if (this.stopped) return;
    let worker;
    try {
      worker = this.createWorker(this.url);
    } catch {
      return this.serverOnly('worker_blocked');
    }
    this.worker = worker;
    worker.addEventListener('error', (ev) => this.worker === worker && this.onError(ev));
    worker.addEventListener(
      'messageerror',
      () => this.worker === worker && this.crash('messageerror'),
    );
    this.rpc = createRpc(worker);
    for (const [m, h] of this.handlers) this.rpc.on(m, h);
    this.rpc.on('ready', () => this.onReady());
    this.timers.ready = setTimeout(() => this.crash('ready_timeout'), this.readyTimeoutMs);
  }

  /** Resolves true when the worker is ready, false when the engine is (or goes) server-only. */
  ready() {
    if (this.info.ready) return Promise.resolve(true);
    if (this.info.mode === 'server_only') return Promise.resolve(false);
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  /** @param {string} method @param {*} [params] @param {Transferable[]} [transfer] */
  call(method, params, transfer) {
    if (!this.rpc) return Promise.reject(new RpcError('engine unavailable', 'server_only'));
    return this.rpc.call(method, params, transfer);
  }

  /** Serve requests coming from the worker (for example `token.get`); re-attached after a restart. */
  /** @param {string} method @param {(p: any) => any} handler */
  handle(method, handler) {
    this.handlers.set(method, handler);
    this.rpc?.on(method, handler);
  }

  stop() {
    this.stopped = true;
    this.clearTimers();
    this.teardown(new RpcError('engine stopped', 'closed'));
    this.settleWaiters(false);
  }
}

/** @param {EngineHostOptions} [opts] */
export const createEngineHost = (opts = {}) => new EngineHost(opts);
