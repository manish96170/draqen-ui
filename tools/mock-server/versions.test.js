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

test('versions: list with filters, create with name clash, get, patch with version check, issues and delete rules', async () => {
  const call = scoped();
  const { access_token: token } = (await call('/v1/auth/session', { method: 'POST' })).body;
  expect((await call('/v1/versions', { token })).body.nodes).toHaveLength(3);
  expect((await call('/v1/versions?include_archived=true', { token })).body.nodes).toHaveLength(4);
  expect((await call('/v1/versions?q=2.0')).status).toBe(401);
  expect((await call('/v1/versions?q=2.0', { token })).body.nodes).toHaveLength(1);
  const body = { name: 'Aurora 2.0', scope_type: 'workspace' };
  const clash = await call('/v1/versions', { method: 'POST', token, body });
  expect([clash.status, clash.body.code]).toEqual([409, 'version_name_taken']);
  const made = await call('/v1/versions', {
    method: 'POST',
    token,
    body: { ...body, name: 'Next' },
  });
  expect([made.status, made.body.version.state]).toEqual([201, 'planned']);
  const id = made.body.version.id;
  const stale = await call(`/v1/versions/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 9, name: 'X' },
  });
  expect(stale.body.code).toBe('version_conflict');
  const saved = await call(`/v1/versions/${id}`, {
    method: 'PATCH',
    token,
    body: { expected_version: 1, name: 'Renamed' },
  });
  expect([saved.body.version.name, saved.body.version.version]).toEqual(['Renamed', 2]);
  const all = (await call('/v1/versions', { token })).body.nodes;
  const prog = all.find((/** @type {any} */ v) => v.name === 'Aurora 1.1');
  expect(
    (await call(`/v1/versions/${prog.id}/issues?kind=fix`, { token })).body.nodes,
  ).toHaveLength(4);
  expect(
    (await call(`/v1/versions/${prog.id}/issues?kind=affects`, { token })).body.nodes,
  ).toHaveLength(0);
  const released = all.find((/** @type {any} */ v) => v.state === 'released');
  const refused = await call(`/v1/versions/${released.id}`, { method: 'DELETE', token });
  expect(refused.body.code).toBe('release_published');
  expect((await call(`/v1/versions/${id}`, { method: 'DELETE', token })).status).toBe(204);
  expect((await call(`/v1/versions/${id}`, { token })).status).toBe(404);
});
