import { expect, test } from '@playwright/test';

// The http layer against the mock API through the Vite proxy (same origin). Each test owns a mock scope, so
// failure knobs and token expiry never leak between parallel tests. Run in the page: the real browser
// fetch transport, the real `createHttp` module.

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function installHttp(page, scope) {
  await page.goto('/');
  await page.evaluate(async (s) => {
    const httpUrl = '/src/platform/api/http.js';
    const { createHttp, createFetchTransport } = await import(/* @vite-ignore */ httpUrl);
    const raw = createFetchTransport();
    const w = /** @type {any} */ (window);
    w.__authErrors = [];
    let token = '';
    const transport = (/** @type {any} */ req) =>
      raw({ ...req, headers: { ...req.headers, 'x-mock-scope': s } });
    const login = async (/** @type {string} */ path) => {
      const r = await transport({ url: `/v1/auth/${path}`, method: 'POST', headers: {} });
      return /** @type {any} */ (r.body).access_token;
    };
    w.__http = createHttp({
      transport,
      baseUrl: '/v1',
      retryDelayMs: 5,
      getToken: async (/** @type {any} */ { forceRefresh } = {}) =>
        forceRefresh || !token ? (token = await login(token ? 'refresh' : 'session')) : token,
      onAuthError: (/** @type {any} */ e) => w.__authErrors.push(e.code),
    });
  }, scope);
}

/** @param {import('@playwright/test').APIRequestContext} request @param {string} scope @param {string} op @param {unknown} [data] */
const control = (request, scope, op, data) =>
  request.post(`/__mock/${op}?scope=${encodeURIComponent(scope)}`, { data });

test('a 401 refreshes the token once and the request then succeeds @smoke', async ({
  page,
  request,
}, info) => {
  const scope = scopeOf(info);
  await installHttp(page, scope);
  const me = () => page.evaluate(() => /** @type {any} */ (window).__http.get('/me'));
  expect((await me()).user.email).toBe('ada@example.test');
  await control(request, scope, 'expire-token');
  expect((await me()).workspace.slug).toBe('acme');
  const state = await (await control(request, scope, 'state')).json();
  expect(state.counters).toMatchObject({ sessions: 1, refreshes: 1 });
  expect(await page.evaluate(() => /** @type {any} */ (window).__authErrors)).toEqual([]);
});

test('a 401 that survives the refresh rejects with unauthenticated and reports it', async ({
  page,
}, info) => {
  await installHttp(page, scopeOf(info));
  const result = await page.evaluate(async () => {
    const w = /** @type {any} */ (window);
    try {
      await w.__http.get('/problems/401');
    } catch (e) {
      const err = /** @type {any} */ (e);
      return { code: err.code, status: err.status, reported: w.__authErrors };
    }
    return null;
  });
  expect(result).toEqual({ code: 'mock_forced', status: 401, reported: ['mock_forced'] });
});

test('problem+json maps to DraqenError; GET retries 5xx, POST does not; latency knob delays', async ({
  page,
  request,
}, info) => {
  const scope = scopeOf(info);
  await installHttp(page, scope);
  await control(request, scope, 'fail-next', { status: 503, code: 'down', count: 1 });
  expect(await page.evaluate(() => /** @type {any} */ (window).__http.get('/ping'))).toEqual({
    ok: true,
  });
  await control(request, scope, 'fail-next', { status: 500, code: 'boom', count: 1 });
  const post = await page.evaluate(() =>
    /** @type {any} */ (window).__http
      .post('/issues', { title: 'x' })
      .catch((/** @type {any} */ e) => ({
        code: e.code,
        status: e.status,
      })),
  );
  expect(post).toEqual({ code: 'boom', status: 500 });
  await control(request, scope, 'latency', { ms: 150 });
  const ms = await page.evaluate(async () => {
    const t0 = performance.now();
    await /** @type {any} */ (window).__http.get('/ping');
    return performance.now() - t0;
  });
  expect(ms).toBeGreaterThanOrEqual(120);
});
