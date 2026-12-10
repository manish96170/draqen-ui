// Batching limits: the server accepts 100 events and 64 KB per request (`UiTelemetryBatch`).

/**
 * Splits events into batches of at most `maxEvents` events and `maxBytes` bytes once the JSON envelope is
 * added. Every character is ASCII after sanitising, so the string length is the byte length.
 * @template T @param {T[]} events @param {number} overhead bytes of the envelope without events
 * @param {{ maxEvents: number, maxBytes: number }} limits @returns {T[][]}
 */
export function splitBatches(events, overhead, { maxEvents, maxBytes }) {
  /** @type {T[][]} */
  const batches = [];
  let cur = /** @type {T[]} */ ([]);
  let size = overhead;
  for (const e of events) {
    const n = JSON.stringify(e).length + 1;
    if (cur.length && (cur.length >= maxEvents || size + n > maxBytes)) {
      batches.push(cur);
      cur = [];
      size = overhead;
    }
    cur.push(e);
    size += n;
  }
  if (cur.length) batches.push(cur);
  return batches;
}
