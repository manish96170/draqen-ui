// Telemetry client (F26 9.13). Events are sanitised on entry, batched (<= 100 events and 60,000 bytes per
// request, the server accepts 100 and 64 KB), sampled once per session and sent every 30 s, when the queue
// is full and when the page is hidden. Sending is injected: the app passes the http client, tests pass a stub.
// Delivery is best effort: a failed batch is dropped, the queue never grows past `maxQueue`.
import { splitBatches } from './batch.js';
import { sanitizeEvent } from './privacy.js';

export const ENDPOINT = '/v1/telemetry/ui';
export const DEFAULT_SAMPLE_PERCENT = 10;

/**
 * @typedef {import('./privacy.js').RawEvent} RawEvent
 * @typedef {import('./privacy.js').WireEvent} WireEvent
 * @typedef {{ send: (batch: object) => Promise<unknown> | void, sessionId: string, appVersion: string, mode?: string,
 *   samplePercent?: number, random?: () => number, now?: () => number, flushMs?: number, maxEvents?: number,
 *   maxBytes?: number, maxQueue?: number, canSend?: () => boolean, collect?: () => void,
 *   page?: EventTarget & { document?: Document }, perf?: Pick<Performance, 'mark' | 'measure'> | undefined }} Options
 */

/** The queue and its delivery. @param {Options} o */
function createQueue(o) {
  const { send, maxEvents = 100, maxBytes = 60_000, maxQueue = 200, canSend = () => true } = o;
  /** @type {WireEvent[]} */
  let queue = [];
  const stats = { queued: 0, sent: 0, batches: 0, dropped: 0 };
  const head = {
    session_id: o.sessionId.slice(0, 36),
    app_version: o.appVersion.slice(0, 32),
    ...(o.mode && { mode: o.mode }),
  };
  const overhead = JSON.stringify({ ...head, events: [] }).length;

  /** @param {WireEvent[]} events */
  async function deliver(events) {
    try {
      await send({ ...head, events });
      stats.sent += events.length;
      stats.batches += 1;
    } catch {
      stats.dropped += events.length;
    }
  }
  return {
    stats,
    /** @param {WireEvent} wire */
    push(wire) {
      queue.push(wire);
      if (queue.length > maxQueue) {
        stats.dropped += queue.length - maxQueue;
        queue = queue.slice(-maxQueue);
      }
      stats.queued = queue.length;
      return queue.length >= maxEvents;
    },
    /** Keeps the queue while the session cannot send yet. */
    async flush() {
      if (!queue.length || !canSend()) return;
      const batches = splitBatches(queue, overhead, { maxEvents, maxBytes });
      queue = [];
      stats.queued = 0;
      await Promise.allSettled(batches.map(deliver));
    },
  };
}

/** `performance.mark` and `measure` under the `dq:` prefix; a missing API or start mark is not an error. @param {Options['perf']} perf @param {(raw: RawEvent) => void} event */
function createMarks(perf, event) {
  return {
    /** @param {string} name */
    mark(name) {
      try {
        perf?.mark(`dq:${name}`);
      } catch {
        /* ignore */
      }
    },
    /** A `dq:` measure, also recorded as a `timing` event. @param {string} name @param {string} start @param {string} [end] */
    measure(name, start, end) {
      try {
        const m = perf?.measure(`dq:${name}`, `dq:${start}`, end ? `dq:${end}` : undefined);
        if (m) event({ name, kind: 'timing', value: m.duration });
      } catch {
        /* ignore */
      }
    },
  };
}

/** Flushes every `ms`, on `pagehide` and when the tab is hidden. @param {NonNullable<Options['page']>} page @param {() => unknown} flush @param {number} ms @returns {() => void} unbind */
function schedule(page, flush, ms) {
  const onHide = () => void flush();
  const onVisibility = () => page.document?.visibilityState === 'hidden' && void flush();
  page.addEventListener?.('pagehide', onHide);
  page.document?.addEventListener('visibilitychange', onVisibility);
  const timer = setInterval(() => void flush(), ms);
  return () => {
    clearInterval(timer);
    page.removeEventListener?.('pagehide', onHide);
    page.document?.removeEventListener('visibilitychange', onVisibility);
  };
}

/** @param {Options} o */
export function createTelemetry(o) {
  const { samplePercent = DEFAULT_SAMPLE_PERCENT, random = Math.random, now = Date.now } = o;
  const { flushMs = 30_000, page = globalThis, perf = globalThis.performance, collect } = o;
  const sampled = random() * 100 < samplePercent;
  const q = createQueue(o);
  let disposed = false;
  const flush = () => (collect && !disposed && collect(), q.flush());
  /** @param {RawEvent} raw @returns {boolean} whether the event was queued */
  function event(raw) {
    if (!sampled || disposed) return false;
    const wire = sanitizeEvent(raw, now());
    if (wire && q.push(wire)) void flush();
    q.stats.dropped += wire ? 0 : 1;
    return wire !== null;
  }
  const unbind = schedule(page, flush, flushMs);
  return {
    sampled,
    stats: q.stats,
    event,
    flush,
    ...createMarks(perf, event),
    /** A product event; only allow-listed props leave the page. @param {string} name @param {Record<string, any>} [props] */
    track: (name, props = {}) =>
      event({
        name,
        kind: 'event',
        value: props.value,
        routeId: props.route_id,
        code: props.code,
        attrs: props,
      }),
    /** Stops the timer and listeners and sends what is left. */
    dispose() {
      if (disposed) return;
      void flush();
      disposed = true;
      unbind();
    },
  };
}

/** @typedef {ReturnType<typeof createTelemetry>} Telemetry */
