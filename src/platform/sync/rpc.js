// Typed request/response RPC over a message port (main thread <-> engine worker), F26-U11.
// Frames: {t:'req',id,m,p} -> {t:'res',id,ok,v|e}, and fire-and-forget {t:'evt',m,p}.
// Transferables: pass a list as the third argument of call/notify, or return withTransfer(value, list) from a handler.

export class RpcError extends Error {
  /** @param {string} message @param {string} [code] */
  constructor(message, code = 'rpc_error') {
    super(message);
    this.name = 'RpcError';
    this.code = code;
  }
}

class Transfer {
  /** @param {*} value @param {Transferable[]} list */
  constructor(value, list) {
    this.value = value;
    this.list = list;
  }
}

/** Wrap a handler result so its buffers are transferred, not copied. @param {*} value @param {Transferable[]} list */
export const withTransfer = (value, list) => new Transfer(value, list);

/** @param {*} err */
const toWireError = (err) => ({
  message: String(err?.message ?? err),
  code: err?.code ?? 'handler_error',
});

/** @param {*} e */
const fromWireError = (e) => new RpcError(e?.message ?? 'rpc failed', e?.code);

class Rpc {
  /** @param {*} port @param {number} timeoutMs */
  constructor(port, timeoutMs) {
    this.port = port;
    this.timeoutMs = timeoutMs;
    /** @type {Map<number, {resolve: Function, reject: Function, timer: any}>} */
    this.entries = new Map();
    /** @type {Map<string, Function>} */
    this.handlers = new Map();
    this.nextId = 1;
    /** @type {Error|null} */
    this.closed = null;
    /** @param {*} ev */
    this.onMessage = (ev) => this.receive(ev?.data);
    port.addEventListener('message', this.onMessage);
  }

  get pending() {
    return this.entries.size;
  }

  /** @param {*} frame @param {Transferable[]} [list] */
  send(frame, list) {
    this.port.postMessage(frame, list ?? []);
  }

  /** @param {*} frame */
  receive(frame) {
    if (!frame || typeof frame !== 'object') return;
    if (frame.t === 'res') this.settle(frame);
    else if (frame.t === 'req' || frame.t === 'evt') this.serve(frame);
  }

  /** @param {*} frame */
  settle(frame) {
    const entry = this.entries.get(frame.id);
    if (!entry) return;
    this.entries.delete(frame.id);
    clearTimeout(entry.timer);
    if (frame.ok) entry.resolve(frame.v);
    else entry.reject(fromWireError(frame.e));
  }

  /** @param {*} frame */
  async serve(frame) {
    const handler = this.handlers.get(frame.m);
    if (frame.t === 'evt') {
      try {
        await handler?.(frame.p);
      } catch {
        // A failing notification handler must not surface as an unhandled rejection.
      }
      return;
    }
    try {
      if (!handler) throw new RpcError(`no handler for ${frame.m}`, 'no_handler');
      const out = await handler(frame.p);
      const xfer = out instanceof Transfer;
      this.send(
        { t: 'res', id: frame.id, ok: true, v: xfer ? out.value : out },
        xfer ? out.list : [],
      );
    } catch (err) {
      if (!this.closed) this.send({ t: 'res', id: frame.id, ok: false, e: toWireError(err) });
    }
  }

  /** @param {string} method @param {*} [params] @param {Transferable[]} [list] @returns {Promise<any>} */
  call(method, params, list) {
    if (this.closed) return Promise.reject(this.closed);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.entries.delete(id);
        reject(new RpcError(`${method} timed out`, 'timeout'));
      }, this.timeoutMs);
      this.entries.set(id, { resolve, reject, timer });
      try {
        this.send({ t: 'req', id, m: method, p: params }, list);
      } catch (err) {
        this.settle({ id, ok: false, e: toWireError(err) });
      }
    });
  }

  /** @param {string} method @param {*} [params] @param {Transferable[]} [list] */
  notify(method, params, list) {
    this.send({ t: 'evt', m: method, p: params }, list);
  }

  /** @param {string} method @param {(p: any) => any} handler */
  on(method, handler) {
    this.handlers.set(method, handler);
    return () => this.handlers.delete(method);
  }

  /** Reject every in-flight call with `error` and refuse new ones. */
  /** @param {Error} [error] */
  close(error = new RpcError('rpc closed', 'closed')) {
    this.closed = error;
    this.port.removeEventListener('message', this.onMessage);
    for (const entry of this.entries.values()) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this.entries.clear();
  }
}

/** @param {{postMessage: Function, addEventListener: Function, removeEventListener: Function}} port @param {{timeoutMs?: number}} [opts] */
export const createRpc = (port, { timeoutMs = 30000 } = {}) => new Rpc(port, timeoutMs);
