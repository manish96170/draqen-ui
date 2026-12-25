// Adapters of the prefs client. `createMemoryPrefsAdapter` behaves like the server (same model as the mock API:
// null resets, locked keys give 422, a stale `expected_version` gives 409 with the current view) and is the test
// and offline default. `createHttpPrefsAdapter` is a thin function over the platform http client.
import { DraqenError } from '@/platform/api/errors.js';
import { applyPatch, createPrefsState, viewOf } from './prefs-model.js';

/**
 * @param {Partial<import('./prefs-model.js').PrefsState>} [init]
 * @returns {import('./prefs-client.js').PrefsAdapter & { state: import('./prefs-model.js').PrefsState }}
 */
export function createMemoryPrefsAdapter(init) {
  const state = createPrefsState(init);
  return {
    state,
    durable: false,
    load: async () => viewOf(state),
    async save(body) {
      const out = applyPatch(state, body);
      if (out.ok) return out.view;
      throw new DraqenError({ code: out.code, status: out.status, fields: out.fields ?? null });
    },
  };
}

/**
 * `GET/PATCH /v1/me/prefs`. A 409 problem document carries the current view in `extensions.current`; the client
 * refetches anyway, so it is not needed here.
 * @param {Pick<import('@/platform/api/http.js').createHttp extends (...a: any) => infer H ? H : never, 'get' | 'patch'>} http
 * @returns {import('./prefs-client.js').PrefsAdapter}
 */
export function createHttpPrefsAdapter(http) {
  return {
    durable: true,
    load: () => http.get('/v1/me/prefs'),
    save: (body, { idempotencyKey }) =>
      http.patch('/v1/me/prefs', body, { headers: { 'idempotency-key': idempotencyKey } }),
  };
}
