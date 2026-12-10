// What telemetry may carry (F26 RULE-48, contract `UiTelemetryBatch`): route ids, counts, durations, error
// codes, request ids and the app version. Everything is checked against an allow-list; text never passes.

export const KINDS = ['error', 'vital', 'timing', 'event'];
export const MAX_ATTRS = 12;

/** Identifier-shaped: no spaces, no `@`, so a title, a sentence or an e-mail address cannot match. */
const TOKEN = /^[A-Za-z0-9][\w.:-]{0,63}$/;
const SHORT = /^[A-Za-z0-9][\w.:-]{0,31}$/;

/** Attribute keys that may leave the page. Anything else is dropped, whatever its value. */
export const ATTR_KEYS = new Set([
  'boundary',
  'fatal',
  'status',
  'count',
  'count_50',
  'count_100',
  'duration_ms',
  'blocking_ms',
  'invoker',
  'interaction',
  'target',
  'p',
  'reason',
  'mode',
  'app_version',
]);

/** Attributes with a closed set of values; anything else is dropped. */
const ENUMS = /** @type {Record<string, string[]>} */ ({
  boundary: ['app', 'route', 'panel'],
  mode: ['embedded', 'fullscreen', 'standalone'],
  interaction: ['pointer', 'keyboard'],
  reason: ['blocked', 'timeout', 'overload', 'closed'],
});

/** @param {unknown} v @param {RegExp} [re] @returns {string | undefined} */
const token = (v, re = TOKEN) => (typeof v === 'string' && re.test(v) ? v : undefined);

/** @param {unknown} v @returns {number | undefined} */
const num = (v) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : undefined;

/** @param {string} key @param {unknown} v */
function attrValue(key, v) {
  if (typeof v === 'boolean') return v;
  if (typeof v !== 'string') return num(v);
  const t = token(v, SHORT);
  return ENUMS[key] ? (ENUMS[key].includes(/** @type {string} */ (t)) ? t : undefined) : t;
}

/** @param {unknown} attrs @returns {Record<string, string | number | boolean> | undefined} */
function cleanAttrs(attrs) {
  if (!attrs || typeof attrs !== 'object') return undefined;
  /** @type {Record<string, string | number | boolean>} */
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (!ATTR_KEYS.has(k) || Object.keys(out).length >= MAX_ATTRS) continue;
    const clean = attrValue(k, v);
    if (clean !== undefined) out[k] = clean;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * @typedef {{ name: string, kind?: string, value?: number, routeId?: string | null, requestId?: string | null,
 *   code?: string | null, attrs?: Record<string, unknown> }} RawEvent
 * @typedef {{ t: number, kind: string, name: string, value?: number, route_id?: string, request_id?: string,
 *   code?: string, attrs?: Record<string, string | number | boolean> }} WireEvent
 * The wire event for `raw`, or null when it has no valid name. Invalid optional fields are dropped one by one.
 * @param {RawEvent} raw @param {number} t epoch ms @returns {WireEvent | null}
 */
export function sanitizeEvent(raw, t) {
  const name = token(raw?.name);
  if (!name) return null;
  const kind = KINDS.includes(/** @type {string} */ (raw.kind))
    ? /** @type {string} */ (raw.kind)
    : 'event';
  /** @type {WireEvent} */
  const out = { t: Math.round(t), kind, name };
  const value = num(raw.value);
  if (value !== undefined) out.value = value;
  const routeId = token(raw.routeId);
  if (routeId) out.route_id = routeId;
  const requestId = token(raw.requestId);
  if (requestId) out.request_id = requestId;
  const code = token(raw.code);
  if (code) out.code = code;
  const attrs = cleanAttrs(raw.attrs);
  if (attrs) out.attrs = attrs;
  return out;
}

/** Short, stable, non-reversible tag for a DOM target (tag, id and class names only; never its text). @param {Element | null | undefined} el */
export function hashTarget(el) {
  if (!el || typeof el.localName !== 'string') return undefined;
  const s = `${el.localName}#${el.id}.${typeof el.className === 'string' ? el.className : ''}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `t${h.toString(36)}`;
}
