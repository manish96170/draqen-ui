// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { startWorker } from './worker.js';

describe('engine worker', () => {
  it('serves requests and announces ready', async () => {
    const sent = [];
    const scope = {
      addEventListener: (_, f) => (scope.f = f),
      removeEventListener() {},
      postMessage: (m) => sent.push(m),
    };
    startWorker(scope);
    expect(sent[0]).toMatchObject({ t: 'evt', m: 'ready' });
    scope.f({ data: { t: 'req', id: 1, m: 'ping' } });
    await Promise.resolve();
    await Promise.resolve();
    expect(sent[1]).toEqual({ t: 'res', id: 1, ok: true, v: 'pong' });
  });
});
