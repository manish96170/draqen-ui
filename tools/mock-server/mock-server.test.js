// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createMockServer } from './server.mjs';

/** @type {Awaited<ReturnType<typeof createMockServer>>} */
let mock;
let n = 0;
beforeAll(async () => void (mock = await createMockServer({ port: 0 })));
afterAll(() => mock.close());

/** A fresh state per call site, so tests do not share knobs. */
const scoped = () => {
  const scope = `t${n++}`;
  /** @param {string} path @param {{ method?: string, body?: unknown, token?: string, headers?: Record<string, string> }} [o] */
  const call = async (path, { method = 'GET', body, token, headers = {} } = {}) => {
    const res = await fetch(mock.url + path, {
      method,
      headers: {
        'x-mock-scope': scope,
        ...headers,
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return {
      status: res.status,
      type: res.headers.get('content-type'),
      body: text && JSON.parse(text),
    };
  };
  return call;
};

test('errors are application/problem+json with a stable code', async () => {
  const call = scoped();
  const r = await call('/v1/me');
  expect(r.status).toBe(401);
  expect(r.type).toBe('application/problem+json');
  expect(r.body).toMatchObject({ status: 401, code: 'unauthenticated', title: 'Unauthorized' });
  expect((await call('/v1/problems/503')).body).toMatchObject({ status: 503, code: 'mock_forced' });
  expect((await call('/v1/nope')).status).toBe(404);
});

test('session issues a token; refresh replaces it; expire-token invalidates it', async () => {
  const call = scoped();
  const first = (await call('/v1/auth/session', { method: 'POST', body: {} })).body.access_token;
  expect((await call('/v1/me', { token: first })).body.user.email).toBe('ada@example.test');
  const second = (await call('/v1/auth/refresh', { method: 'POST' })).body.access_token;
  expect(second).not.toBe(first);
  expect((await call('/v1/me', { token: first })).status).toBe(401);
  await call('/__mock/expire-token', { method: 'POST' });
  expect((await call('/v1/me', { token: second })).status).toBe(401);
  expect((await call('/__mock/state')).body.counters).toMatchObject({ sessions: 1, refreshes: 1 });
});

test('issues: list, get, create, validation and version conflicts', async () => {
  const call = scoped();
  const token = (await call('/v1/auth/session', { method: 'POST' })).body.access_token;
  expect((await call('/v1/issues?limit=3', { token })).body.items).toHaveLength(3);
  expect((await call('/v1/issues/DQ-1', { token })).body.version).toBe(1);
  expect((await call('/v1/issues/DQ-999', { token })).status).toBe(404);
  const bad = await call('/v1/issues', { method: 'POST', body: {}, token });
  expect(bad.body).toMatchObject({ status: 400, fields: { title: 'required' } });
  const made = await call('/v1/issues', { method: 'POST', body: { title: 'New' }, token });
  expect(made.status).toBe(201);
  const patch = (/** @type {number} */ v) =>
    call(`/v1/issues/${made.body.id}`, {
      method: 'PATCH',
      body: { title: 'x', expected_version: v },
      token,
    });
  expect((await patch(1)).body.version).toBe(2);
  expect((await patch(1)).body).toMatchObject({ status: 409, code: 'version_conflict' });
});

test('fail-next fails the next N requests, then recovers; reset restores the seed', async () => {
  const call = scoped();
  await call('/__mock/fail-next', {
    method: 'POST',
    body: { status: 503, code: 'down', count: 2 },
  });
  expect((await call('/v1/ping')).body).toMatchObject({ status: 503, code: 'down' });
  expect((await call('/v1/ping')).status).toBe(503);
  expect((await call('/v1/ping')).status).toBe(200);
  await call('/__mock/latency', { method: 'POST', body: { ms: 40 } });
  const t0 = Date.now();
  await call('/v1/ping');
  expect(Date.now() - t0).toBeGreaterThanOrEqual(30);
  await call('/__mock/reset', { method: 'POST' });
  expect((await call('/__mock/state')).body.knobs.latencyMs).toBe(0);
});

test('telemetry: needs a token, validates the batch like the real sink and keeps what it accepted', async () => {
  const call = scoped();
  const batch = {
    session_id: 's-1',
    app_version: 'dev',
    events: [
      { t: 1, kind: 'vital', name: 'inp_ms', value: 120, route_id: 'home', attrs: { p: 98 } },
      { t: 2, kind: 'error', name: 'ui_error', code: 'render_failed' },
    ],
  };
  const post = (/** @type {unknown} */ body, token = 'any') =>
    call('/v1/telemetry/ui', { method: 'POST', body, token });
  expect((await call('/v1/telemetry/ui', { method: 'POST', body: batch })).status).toBe(401);
  expect((await post(batch)).status).toBe(202);
  const bad = (/** @type {object} */ patch) => post({ ...batch, ...patch });
  expect((await bad({ events: [{ t: 1, name: 'x', title: 'Fix login' }] })).status).toBe(400);
  expect((await bad({ events: [{ t: 1, name: 'x', attrs: { a: { b: 1 } } }] })).status).toBe(400);
  expect(
    (await bad({ events: Array.from({ length: 101 }, () => ({ t: 1, name: 'x' })) })).status,
  ).toBe(400);
  expect((await bad({ events: [{ t: 1, name: 'x'.repeat(65) }] })).status).toBe(400);
  expect((await bad({ session_id: undefined })).status).toBe(400);
  const big = {
    t: 1,
    name: 'x',
    attrs: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`k${i}`, 'y'.repeat(900)])),
  };
  expect((await bad({ events: Array.from({ length: 8 }, () => big) })).status).toBe(400);
  const { telemetry } = (await call('/__mock/state')).body;
  expect(telemetry.batches).toBe(1);
  expect(telemetry.events).toEqual(batch.events);
});

test('prefs: GET returns the view, PATCH merges, resets with null, rejects locked keys and stale versions', async () => {
  const call = scoped();
  const token = (await call('/v1/auth/session', { method: 'POST' })).body.access_token;
  const get = await call('/v1/me/prefs', { token });
  expect(get.body).toMatchObject({
    version: 1,
    locked: ['density'],
    sources: { theme: 'default' },
  });
  const set = await call('/v1/me/prefs', {
    method: 'PATCH',
    token,
    body: { theme: 'dark', expected_version: 1 },
  });
  expect(set.body).toMatchObject({
    version: 2,
    effective: { theme: 'dark' },
    sources: { theme: 'user' },
  });
  const stale = await call('/v1/me/prefs', {
    method: 'PATCH',
    token,
    body: { theme: 'light', expected_version: 1 },
  });
  expect(stale.status).toBe(409);
  expect(stale.body.extensions.current.version).toBe(2);
  const locked = await call('/v1/me/prefs', {
    method: 'PATCH',
    token,
    body: { density: 'comfortable' },
  });
  expect(locked.status).toBe(422);
  expect(locked.body.fields).toEqual({ density: 'setting_locked' });
  const reset = await call('/v1/me/prefs', { method: 'PATCH', token, body: { theme: null } });
  expect(reset.body.effective.theme).toBe('system');
  expect((await call('/v1/me/prefs')).status).toBe(401);
});

test('prefs: an Idempotency-Key replays the first response without applying the patch again', async () => {
  const call = scoped();
  const token = (await call('/v1/auth/session', { method: 'POST' })).body.access_token;
  const patch = () =>
    call('/v1/me/prefs', {
      method: 'PATCH',
      token,
      headers: { 'idempotency-key': 'k1' },
      body: { theme: 'dark', expected_version: 1 },
    });
  const first = await patch();
  const again = await patch();
  expect(again.status).toBe(200);
  expect(again.body).toEqual(first.body);
  expect((await call('/v1/me/prefs', { token })).body.version).toBe(2);
});

test('cycles: list, create with overlap refusal, get, capacity, preview and delete rules', async () => {
  const call = scoped();
  const { access_token: token } = (await call('/v1/auth/session', { method: 'POST' })).body;
  const list = await call('/v1/cycles?team_id=team-1&first=2', { token });
  expect(list.body.nodes.map((/** @type {any} */ c) => c.number)).toEqual([3, 2]);
  expect(list.body.page_info.has_next_page).toBe(true);
  expect((await call('/v1/cycles?team_id=team-2', { token })).body.nodes).toEqual([]);
  expect((await call('/v1/cycles', { token })).status).toBe(400);
  expect((await call('/v1/cycles?team_id=team-1')).status).toBe(401);
  const mine = (await call('/v1/cycles?team_id=team-1', { token })).body.nodes;
  const clash = await call('/v1/cycles', {
    method: 'POST',
    token,
    body: { team_id: 'team-1', starts_at: mine[0].starts_at, ends_at: mine[0].ends_at },
  });
  expect([clash.status, clash.body.code]).toEqual([409, 'cycle_overlap']);
  const made = await call('/v1/cycles', {
    method: 'POST',
    token,
    body: { team_id: 'team-2', starts_at: '2027-01-01T00:00:00Z', ends_at: '2027-01-15T00:00:00Z' },
  });
  expect([made.status, made.body.cycle.number, made.body.cycle.state]).toEqual([
    201,
    1,
    'upcoming',
  ]);
  const id = made.body.cycle.id;
  expect((await call(`/v1/cycles/${id}`, { token })).body.id).toBe(id);
  expect((await call(`/v1/cycles/${id}/capacity`, { token })).body.rows).toEqual([]);
  expect(
    (await call(`/v1/cycles/${mine[1].id}/complete-preview`, { token })).body.unfinished_count,
  ).toBe(5);
  expect((await call(`/v1/cycles/${mine[1].id}`, { method: 'DELETE', token })).body.code).toBe(
    'cycle_started',
  );
  expect((await call(`/v1/cycles/${id}`, { method: 'DELETE', token })).status).toBe(204);
  expect((await call(`/v1/cycles/${id}`, { token })).status).toBe(404);
});

test('fields: list with filters, create with duplicate refusal, patch with version check, archive, usage and matrix', async () => {
  const call = scoped();
  const { access_token: token } = (await call('/v1/auth/session', { method: 'POST' })).body;
  const active = (await call('/v1/fields', { token })).body.nodes;
  expect(active.some((/** @type {any} */ f) => f.archived)).toBe(false);
  const all = (await call('/v1/fields?include_archived=true', { token })).body.nodes;
  expect(all.length).toBe(active.length + 1);
  expect((await call('/v1/fields?kind=role', { token })).body.nodes).toHaveLength(1);
  expect((await call('/v1/fields')).status).toBe(401);
  const body = { key: 'region', type: 'select', name_i18n: { en: 'Region' } };
  const made = await call('/v1/fields', { method: 'POST', token, body });
  expect([made.status, made.body.kind]).toEqual([201, 'custom']);
  expect((await call('/v1/fields', { method: 'POST', token, body })).body.code).toBe('duplicate');
  const id = made.body.id;
  const stale = await call(`/v1/fields/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 9, name_i18n: { en: 'Area' } },
  });
  expect(stale.body.code).toBe('version_conflict');
  const patched = await call(`/v1/fields/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 1, name_i18n: { en: 'Area' } },
  });
  expect([patched.body.name_i18n.en, patched.body.version]).toEqual(['Area', 2]);
  const archived = await call(`/v1/fields/${id}/archive`, { method: 'POST', token });
  expect(archived.body.archived).toBe(true);
  expect((await call(`/v1/fields/${id}/usage`, { token })).body.issues_with_value.count).toBe(0);
  const matrix = (await call('/v1/field-configs?scope=workspace', { token })).body;
  expect(matrix.draft.changed_cells).toBe(2);
  expect((await call('/v1/field-configs/draft', { method: 'DELETE', token })).status).toBe(204);
  expect((await call('/v1/field-configs?scope=workspace', { token })).body.draft).toBeNull();
});

test('workflows: get with the draft, patch with version check and replay, validate, publish, discard, archive, gate types and visibility', async () => {
  const call = scoped();
  const { access_token: token } = (await call('/v1/auth/session', { method: 'POST' })).body;
  const id = '00000000-0000-4000-8000-000000000a01';
  const sid = '00000000-0000-4000-8000-000000000b02';
  expect((await call(`/v1/workflows/${id}`)).status).toBe(401);
  expect((await call('/v1/workflows/nope', { token })).status).toBe(404);
  const first = (await call(`/v1/workflows/${id}?include=draft`, { token })).body;
  expect([first.live.statuses.length, first.draft]).toEqual([4, undefined]);
  const rename = { ops: [{ op: 'status.update', args: { id: sid, name_i18n: { en: 'Doing' } } }] };
  const patched = await call(`/v1/workflows/${id}`, {
    method: 'PATCH',
    token,
    headers: { 'idempotency-key': 'k1' },
    body: rename,
  });
  expect([patched.status, patched.body.draft.version]).toEqual([200, 1]);
  const replay = await call(`/v1/workflows/${id}`, {
    method: 'PATCH',
    token,
    headers: { 'idempotency-key': 'k1' },
    body: rename,
  });
  expect(replay.body.draft.version).toBe(1);
  const stale = await call(`/v1/workflows/${id}`, {
    method: 'PATCH',
    token,
    body: { ...rename, expected_draft_version: 9 },
  });
  expect(stale.body.code).toBe('version_conflict');
  expect((await call(`/v1/workflows/${id}/validate`, { method: 'POST', token })).body.ok).toBe(
    true,
  );
  const pub = await call(`/v1/workflows/${id}/publish`, {
    method: 'POST',
    token,
    body: { expected_draft_version: 1 },
  });
  expect(pub.body.version).toBe(4);
  const live = (await call(`/v1/workflows/${id}?include=draft`, { token })).body;
  expect([live.live.statuses[1].name_default, live.draft]).toEqual(['Doing', undefined]);
  await call(`/v1/workflows/${id}`, { method: 'PATCH', token, body: rename });
  expect((await call(`/v1/workflows/${id}/draft`, { method: 'DELETE', token })).status).toBe(204);
  const archived = await call(`/v1/workflows/${id}/archive`, { method: 'POST', token });
  expect(archived.body.archived_at).toBeTruthy();
  expect((await call('/v1/gate-types', { token })).body.nodes.length).toBe(3);
  const wait = '00000000-0000-4000-8000-000000000b03';
  const vis = `/v1/statuses/${wait}/visibility`;
  expect((await call(`${vis}?team_id=team-1`, { token })).body.hidden_for).toHaveLength(1);
  const put = await call(vis, {
    method: 'PUT',
    token,
    body: { team_id: 'team-1', hidden_for: [] },
  });
  expect(put.body.hidden_for).toEqual([]);
  expect((await call(`${vis}?team_id=team-1`, { token })).body.hidden_for).toEqual([]);
});
