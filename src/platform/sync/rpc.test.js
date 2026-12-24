// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { createRpc, RpcError, withTransfer } from './rpc.js';

function pair() {
  const mk = () => {
    const l = new Set();
    return { l, addEventListener: (_, f) => l.add(f), removeEventListener: (_, f) => l.delete(f) };
  };
  const a = mk();
  const b = mk();
  a.sent = [];
  a.postMessage = (data, list) => {
    a.sent.push(list);
    queueMicrotask(() => for_each(b.l, data));
  };
  b.postMessage = (data) => queueMicrotask(() => for_each(a.l, data));
  return [a, b];
}
const for_each = (set, data) => {
  for (const f of set) f({ data });
};

describe('rpc', () => {
  it('round-trips a call and passes transferables', async () => {
    const [a, b] = pair();
    const client = createRpc(a);
    createRpc(b).on('echo', (p) => withTransfer(p, []));
    const buf = new ArrayBuffer(4);
    expect(await client.call('echo', { n: 1 }, [buf])).toEqual({ n: 1 });
    expect(a.sent[0]).toEqual([buf]);
  });

  it('rejects with a typed error from a handler and for a missing handler', async () => {
    const [a, b] = pair();
    const client = createRpc(a);
    createRpc(b).on('boom', () => {
      throw Object.assign(new Error('bad'), { code: 'nope' });
    });
    await expect(client.call('boom')).rejects.toMatchObject({ message: 'bad', code: 'nope' });
    await expect(client.call('x')).rejects.toMatchObject({ code: 'no_handler' });
  });

  it('delivers notifications and rejects pending calls on close', async () => {
    const [a, b] = pair();
    const seen = [];
    createRpc(b).on('evt', (p) => seen.push(p));
    const client = createRpc(a);
    client.notify('evt', 7);
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toEqual([7]);
    const never = createRpc(a, { timeoutMs: 1e6 }).call('slow');
    const rpc = createRpc(a);
    const p = rpc.call('slow');
    rpc.close();
    await expect(p).rejects.toBeInstanceOf(RpcError);
    await expect(rpc.call('y')).rejects.toMatchObject({ code: 'closed' });
    never.catch(() => {});
  });

  it('swallows errors thrown by notification handlers', async () => {
    const [a, b] = pair();
    createRpc(b).on('evt', () => {
      throw new Error('x');
    });
    createRpc(a).notify('evt');
    await new Promise((r) => setTimeout(r, 5));
  });

  it('times out', async () => {
    const [a] = pair();
    await expect(createRpc(a, { timeoutMs: 5 }).call('x')).rejects.toMatchObject({
      code: 'timeout',
    });
  });
});
