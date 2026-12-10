// Lazy observability boot (F26 9.13, 9.14): telemetry client, vitals collectors and the debug HUD. Loaded by
// boot.jsx only for `<draqen-app telemetry>` (host opt-in) or `<draqen-app debug>`; a page with neither never
// downloads this chunk. Errors reach telemetry through the same `draqen:error` event the host receives, so a
// boundary, the router and boot all report once and nothing here touches their code.
import { createHttp } from '@/platform/api/http.js';
import { DEFAULT_SAMPLE_PERCENT, ENDPOINT, createTelemetry } from './telemetry.js';

/** Debug-only mode keeps a short queue: it only exists to be printed. */
export const PRINT_QUEUE = 50;

/** `telemetry` attribute: absent = off, empty = the default rate, a number = that percent (0 turns it off). @param {string | null | undefined} v @returns {number | null} */
export function parseSample(v) {
  if (v == null) return null;
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n)
    ? Math.min(100, Math.max(0, n))
    : DEFAULT_SAMPLE_PERCENT;
}

/** The telemetry event of a `draqen:error` detail: identifiers only, never the message. @param {any} d @param {string | null | undefined} fallbackRoute @returns {import('./privacy.js').RawEvent} */
export const errorEvent = (d, fallbackRoute) => ({
  name: 'ui_error',
  kind: 'error',
  code: d?.code,
  routeId: d?.routeId ?? fallbackRoute,
  requestId: d?.requestId,
  attrs: { boundary: d?.boundary, fatal: Boolean(d?.fatal), status: d?.status ?? undefined },
});

/** @typedef {{ router: { getState(): { routeId: string | null }, subscribe(fn: () => void): () => void },
 *   store: { getState(): any }, auth: { getToken: Function } }} Services */

/**
 * The client. With the host opt-in it sends through its own http client: a 401 there must not end the user's
 * session (no `onAuthError`) and a failed batch is dropped, not retried. Without it (debug only) it prints.
 * @param {import('@/app/boot.jsx').AppProps} props @param {Services} s @param {() => void} collect
 */
export function createClient(props, { store, auth }, collect) {
  const percent = parseSample(props.telemetry);
  const http = createHttp({ getToken: /** @type {any} */ (auth.getToken), retries: 0 });
  return createTelemetry({
    sessionId: globalThis.crypto?.randomUUID?.() ?? `s${Date.now().toString(36)}`,
    appVersion: import.meta.env?.VITE_DRAQEN_VERSION ?? 'dev',
    mode: props.mode,
    samplePercent: percent ?? 100,
    canSend: () => percent === null || store.getState().session.status === 'ready',
    maxQueue: percent === null ? PRINT_QUEUE : undefined,
    send:
      percent === null
        ? (batch) => void console.debug('[draqen telemetry]', batch)
        : (batch) => http.post(ENDPOINT, batch, { keepalive: true }),
    page: globalThis.window,
    collect,
  });
}

/**
 * @param {import('@/app/boot.jsx').BootContext} ctx @param {Services} services
 * @param {(fn: () => void) => void} onDispose @param {() => boolean} isDisposed
 */
export async function startObservability(ctx, services, onDispose, isDisposed) {
  const { rootEl, props } = ctx;
  const { router } = services;
  const { createPerf } = await import('@/platform/perf/collectors.js');
  if (isDisposed()) return;
  const getRoute = () => router.getState().routeId;
  const perf = createPerf({ getRoute });
  const drain = () => perf.report().forEach((e) => telemetry.event(e));
  const telemetry = createClient(props, services, drain);
  const onError = (/** @type {Event} */ e) =>
    telemetry.event(errorEvent(/** @type {CustomEvent} */ (e).detail, getRoute()));
  rootEl.addEventListener('draqen:error', onError);
  let route = getRoute();
  const offRoute = router.subscribe(() => {
    if (getRoute() !== route) drain();
    route = getRoute();
  });
  onDispose(perf.dispose);
  onDispose(telemetry.dispose);
  onDispose(offRoute);
  onDispose(() => rootEl.removeEventListener('draqen:error', onError));
  if (props.debug) await startDebug(ctx, { perf, telemetry, getRoute }, onDispose, isDisposed);
}

/** The HUD, and `window.__draqenPerf` for Playwright. @param {import('@/app/boot.jsx').BootContext} ctx @param {{ perf: import('@/platform/perf/collectors.js').Perf, telemetry: import('./telemetry.js').Telemetry, getRoute: () => string | null }} o @param {(fn: () => void) => void} onDispose @param {() => boolean} isDisposed */
async function startDebug(ctx, { perf, telemetry, getRoute }, onDispose, isDisposed) {
  const w = /** @type {any} */ (window);
  w.__draqenPerf = Object.assign(perf, { telemetry: telemetry.stats });
  onDispose(() => void delete w.__draqenPerf);
  const { startHud } = await import('@/platform/perf/hud.js');
  if (isDisposed()) return;
  const { rootEl, styleTarget, mount, nonce } = ctx;
  onDispose(startHud({ rootEl, styleTarget, mount, nonce, perf, telemetry, getRoute }));
}
