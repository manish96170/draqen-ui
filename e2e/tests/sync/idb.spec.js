// @ts-nocheck: the callbacks run inside the page against the untyped engine module.
// Real IndexedDB in Chromium, Firefox and WebKit (F26-U10). The unit tests use fake-indexeddb; this is the
// proof that the wrapper, upgrades, versionchange handling and hydrate work on the browsers' own implementations.
import { expect, test } from '@playwright/test';

/** Runs `fn(engine, name)` in the page with the engine module and a database name that is unique per run. */
async function inPage(
  /** @type {import('@playwright/test').Page} */ page,
  /** @type {(engine: any, name: string) => Promise<any>} */ fn,
) {
  return page.evaluate(
    async ([src, name]) => {
      const path = '/src/platform/sync/engine/index.js';
      const engine = await import(/* @vite-ignore */ path);
      return new Function('engine', 'name', `return (${src})(engine, name)`)(engine, name);
    },
    [fn.toString(), `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`],
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixtures/idb-page.html');
});

test('persists across reopen and keeps the schema record', async ({ page }) => {
  const r = await inPage(page, async (e, name) => {
    const n = e.dbName(name, 'u1');
    const db = await e.openDatabase(n, e.MAIN_SCHEMA);
    await db.putMany('e_Team', [{ id: 'b' }, { id: 'a' }]);
    await db.put('meta', 7, 'last_sync_id');
    db.close();
    const again = await e.openDatabase(n, e.MAIN_SCHEMA);
    const out = {
      persistence: again.persistence,
      degraded: again.degraded,
      teams: (await again.getAll('e_Team')).map((t) => t.id),
      lastSync: await again.get('meta', 'last_sync_id'),
      schema: await again.get('meta', 'schema'),
    };
    again.close();
    await e.deleteDatabase(n);
    return out;
  });
  expect(r).toEqual({
    persistence: 'idb',
    degraded: null,
    teams: ['a', 'b'],
    lastSync: 7,
    schema: { version: 1 },
  });
});

test('a failing transaction leaves no partial write', async ({ page }) => {
  const r = await inPage(page, async (e, name) => {
    const db = await e.openDatabase(e.dbName(name, 'u'), e.MAIN_SCHEMA);
    const error = await db
      .tx(['e_Team', 'meta'], 'readwrite', async (o) => {
        await o.put('e_Team', { id: 'lost' });
        await o.put('meta', 1, 'last_sync_id');
        throw new Error('apply failed');
      })
      .catch((x) => x.message);
    const out = {
      error,
      teams: await db.getAll('e_Team'),
      sync: await db.get('meta', 'last_sync_id'),
    };
    db.close();
    await e.deleteDatabase(e.dbName(name, 'u'));
    return out;
  });
  expect(r).toEqual({ error: 'apply failed', teams: [], sync: undefined });
});

test('upgrades v1 to v2 in place with a migration, and drops a changed store', async ({ page }) => {
  const r = await inPage(page, async (e, name) => {
    const v1 = {
      name: 'main',
      version: 1,
      stores: { meta: { keyPath: null }, e_Team: { keyPath: 'id' }, e_Label: { keyPath: 'id' } },
    };
    const db = await e.openDatabase(name, v1);
    await db.put('e_Team', { id: 't1', name: 'old' });
    await db.put('e_Label', { id: 'l1' });
    db.close();
    const v2 = {
      ...v1,
      version: 2,
      stores: { ...v1.stores, e_Label: { keyPath: 'uuid' }, e_Status: { keyPath: 'id' } },
      migrations: {
        2: (ctx) => e.rewriteRows(ctx, 'e_Team', (r) => ({ ...r, name: r.name.toUpperCase() })),
      },
    };
    const up = await e.openDatabase(name, v2);
    const out = {
      team: await up.get('e_Team', 't1'),
      labels: await up.getAll('e_Label'),
      status: await up.getAll('e_Status'),
      stale: await up.get('meta', 'bootstrap_state'),
      reset: up.reset,
    };
    up.close();
    await e.deleteDatabase(name);
    return out;
  });
  expect(r).toEqual({
    team: { id: 't1', name: 'OLD' },
    labels: [],
    status: [],
    stale: 'stale:Label',
    reset: false,
  });
});

test('VersionError: an older bundle deletes the database (main) or surfaces the error (queue)', async ({
  page,
}) => {
  const r = await inPage(page, async (e, name) => {
    const v = (version) => ({ name: 'main', version, stores: { meta: { keyPath: null } } });
    (await e.openDatabase(name, v(3))).close();
    const code = await e.openDatabase(name, v(1)).then(
      () => 'opened',
      (x) => x.code,
    );
    const db = await e.openDatabase(name, v(1), { resetOnFailure: true });
    const out = { code, reset: db.reset, persistence: db.persistence };
    db.close();
    await e.deleteDatabase(name);
    return out;
  });
  expect(r).toEqual({ code: 'version', reset: true, persistence: 'idb' });
});

test('versionchange closes the old connection so the upgrade proceeds', async ({ page }) => {
  const r = await inPage(page, async (e, name) => {
    const v = (version) => ({ name: 'main', version, stores: { meta: { keyPath: null } } });
    const old = await e.openDatabase(name, v(1));
    let event = null;
    old.on('versionchange', (x) => (event = x));
    const next = await e.openDatabase(name, v(2), { blockedTimeoutMs: 3000 });
    const code = await old.get('meta', 'x').then(
      () => 'ok',
      (x) => x.code,
    );
    const out = { event, code, persistence: next.persistence };
    next.close();
    await e.deleteDatabase(name);
    return out;
  });
  expect(r).toEqual({ event: { newVersion: 2 }, code: 'closed', persistence: 'idb' });
});

test('a blocked open falls back to memory instead of hanging', async ({ page }) => {
  const r = await inPage(page, async (e, name) => {
    const holder = await new Promise((resolve) => {
      const q = indexedDB.open(name, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('meta');
      q.onsuccess = () => resolve(q.result);
    });
    let blocked = false;
    const db = await e.openDatabase(
      name,
      { name: 'main', version: 2, stores: { meta: { keyPath: null } } },
      { blockedTimeoutMs: 200, onBlocked: () => (blocked = true) },
    );
    const out = { blocked, persistence: db.persistence, degraded: db.degraded };
    holder.close();
    await e.deleteDatabase(name);
    return out;
  });
  expect(r).toEqual({ blocked: true, persistence: 'memory', degraded: 'blocked' });
});

test('hydrates 50,000 issue rows (50 segments) within 1.5 s', async ({ page }, info) => {
  const r = await inPage(page, async (e, name) => {
    const db = await e.openDatabase(e.dbName(name, 'u'), e.MAIN_SCHEMA);
    await db.tx(
      'e_Issue_seg',
      'readwrite',
      async (o) => {
        for (let c = 0; c < 50; c++) {
          const rows = Array.from({ length: 1000 }, (_, i) => ({
            id: `i${c * 1000 + i}`,
            _sid: 1,
            team_id: `t${i % 20}`,
            status_id: `s${i % 7}`,
            title: `Issue number ${c * 1000 + i} with a realistic title`,
            updated_at: '2026-11-20T10:00:00Z',
            labels: ['l1', 'l2'],
          }));
          await o.put('e_Issue_seg', rows, c);
        }
      },
      { durability: 'relaxed' },
    );
    db.close();
    const cold = await e.openDatabase(e.dbName(name, 'u'), e.MAIN_SCHEMA);
    const t0 = performance.now();
    const h = await e.hydrate(cold);
    const wall = performance.now() - t0;
    cold.close();
    await e.deleteDatabase(e.dbName(name, 'u'));
    return { rows: h.entities.issues.length, wall };
  });
  info.annotations.push({ type: 'hydrate-50k-ms', description: r.wall.toFixed(0) });
  expect(r.rows).toBe(50000);
  expect(r.wall).toBeLessThan(1500);
});
