// @vitest-environment node
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createMockServer } from './server.mjs';

/** @type {Awaited<ReturnType<typeof createMockServer>>} */
let mock;
beforeAll(async () => void (mock = await createMockServer({ port: 0 })));
afterAll(() => mock.close());

/** @param {string} path @param {{ method?: string, body?: unknown, token?: string }} [o] */
const call = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(mock.url + path, {
    method,
    headers: {
      'x-mock-scope': 'customers-test',
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text && JSON.parse(text) };
};

test('customers: list with search, sort and keyset paging, create, patch with version check, archive and related reads', async () => {
  const { access_token: token } = (await call('/v1/auth/session', { method: 'POST' })).body;
  expect((await call('/v1/customers')).status).toBe(401);
  const page1 = (await call('/v1/customers?count=true', { token })).body;
  expect(page1.nodes).toHaveLength(50);
  expect(page1.page_info).toMatchObject({ has_next_page: true, total_count: 51 });
  const page2 = (await call(`/v1/customers?after=${page1.page_info.end_cursor}`, { token })).body;
  expect(page2.nodes).toHaveLength(1);
  expect(page2.page_info.has_next_page).toBe(false);
  expect((await call('/v1/customers?q=acme', { token })).body.nodes).toHaveLength(1);
  expect(
    (await call('/v1/customers?include_archived=true&q=legacy', { token })).body.nodes,
  ).toHaveLength(1);
  expect((await call('/v1/customers?q=legacy', { token })).body.nodes).toHaveLength(0);
  const desc = (
    await call('/v1/customers?order_by=open_issue_count&order_dir=desc&first=1', { token })
  ).body;
  expect(desc.nodes[0].name).toBe('Acme Corp');
  const body = { name: 'Acme Corp' };
  expect((await call('/v1/customers', { method: 'POST', token, body })).body.code).toBe('conflict');
  expect((await call('/v1/customers', { method: 'POST', token, body: { name: ' ' } })).status).toBe(
    422,
  );
  const made = await call('/v1/customers', { method: 'POST', token, body: { name: 'Next' } });
  expect([made.status, made.body.customer.status]).toEqual([201, 'active']);
  const id = made.body.customer.id;
  const stale = await call(`/v1/customers/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 9, name: 'X' },
  });
  expect(stale.body.code).toBe('conflict');
  const saved = await call(`/v1/customers/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 1, name: 'Renamed' },
  });
  expect([saved.body.customer.name, saved.body.customer.version]).toEqual(['Renamed', 2]);
  const archived = await call(`/v1/customers/${id}/archive`, { method: 'POST', token });
  expect(archived.body.customer.status).toBe('archived');
  const acme = page1.nodes.find((/** @type {any} */ c) => c.name === 'Acme Corp').id;
  expect((await call(`/v1/customers/${acme}/contacts`, { token })).body.nodes).toHaveLength(2);
  expect((await call(`/v1/customers/${acme}/domains`, { token })).body.nodes).toHaveLength(1);
  expect((await call(`/v1/customers/${acme}/notes`, { token })).body.nodes).toHaveLength(1);
  expect((await call(`/v1/customers/${acme}/summary`, { token })).body.open_issue_count).toBe(5);
  expect((await call('/v1/customers/nope', { token })).status).toBe(404);
});

test('customers: ARR only for customer.financial.read together with include=financial; stale expected_version is refused', async () => {
  const get = async (/** @type {string} */ who, /** @type {string} */ path) =>
    (await call(`/v1/customers${path}`, { token: `mock:${who}@example.test` })).body;
  const listed = async (/** @type {string} */ who, /** @type {string} */ inc) =>
    (await get(who, `?q=acme&include=${inc}`)).nodes[0];
  expect((await listed('custmanager', 'tier,financial')).arr_base).toBeTruthy();
  expect((await listed('custmanager', 'tier')).arr_base).toBeUndefined();
  expect((await listed('custreader', 'tier,financial')).arr_base).toBeUndefined();
  const id = (await listed('custreader', 'tier,financial')).id;
  const one = await get('custreader', `/${id}?include=tier,financial`);
  expect(one.customer.arr_base).toBeUndefined();
  const token = 'mock:custmanager@example.test';
  const patch = (/** @type {number} */ v) =>
    call(`/v1/customers/${id}`, {
      method: 'PATCH',
      token,
      body: { expected_version: v, name: 'Acme Corp' },
    });
  expect((await patch(7)).body.code).toBe('conflict');
  expect((await patch(1)).status).toBe(200);
  expect((await patch(1)).status).toBe(409);
  expect((await patch(2)).status).toBe(200);
});
