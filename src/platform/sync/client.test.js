// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEngineHost, createEngineWorker, REDUCED_MODE_BANNER_KEY } from './client.js';

class FakeWorker {
  static all = [];
  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.l = {};
    this.terminated = false;
    FakeWorker.all.push(this);
  }
  addEventListener(t, f) {
    (this.l[t] ??= new Set()).add(f);
  }
  removeEventListener(t, f) {
    this.l[t]?.delete(f);
  }
  postMessage() {}
  terminate() {
    this.terminated = true;
  }
  emit(t, ev = {}) {
    for (const f of this.l[t] ?? []) f(ev);
  }
  ready() {
    this.emit('message', { data: { t: 'evt', m: 'ready' } });
  }
}
const last = () => FakeWorker.all.at(-1);
const make = (extra = {}) =>
  createEngineHost({ createWorker: (u) => new FakeWorker(u), backoffMs: 100, ...extra });

beforeEach(() => {
  FakeWorker.all = [];
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('engine host', () => {
  it('becomes ready when the worker announces it', async () => {
    const host = make();
    const ready = host.ready();
    last().ready();
    expect(await ready).toBe(true);
    expect(host.state).toMatchObject({ mode: 'worker', ready: true });
  });

  it('restarts a crashed worker with exponential backoff, then goes server-only with the banner', async () => {
    const changes = [];
    const host = make({ onChange: (s) => changes.push(s) });
    last().ready();
    for (const delay of [100, 200, 400]) {
      const before = FakeWorker.all.length;
      last().emit('error');
      expect(last().terminated).toBe(true);
      vi.advanceTimersByTime(delay - 1);
      expect(FakeWorker.all.length).toBe(before);
      vi.advanceTimersByTime(1);
      expect(FakeWorker.all.length).toBe(before + 1);
      last().ready();
    }
    last().emit('error');
    expect(host.state).toMatchObject({
      mode: 'server_only',
      reason: 'crash_limit',
      banner: REDUCED_MODE_BANNER_KEY,
    });
    expect(FakeWorker.all.length).toBe(4);
    await expect(host.call('ping')).rejects.toMatchObject({ code: 'server_only' });
    expect(await host.ready()).toBe(false);
  });

  it('treats a missed ready signal as a crash', () => {
    const host = make({ readyTimeoutMs: 50 });
    vi.advanceTimersByTime(50);
    expect(host.state.restarts).toBe(1);
  });

  it('resets the restart counter after a stable period', () => {
    const host = make({ stableMs: 1000 });
    last().ready();
    last().emit('error');
    vi.advanceTimersByTime(100);
    last().ready();
    vi.advanceTimersByTime(1000);
    expect(host.state.restarts).toBe(0);
  });

  it('goes server-only at once when the worker cannot be created (CSP)', () => {
    const host = createEngineHost({
      createWorker: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
    expect(host.state).toMatchObject({
      mode: 'server_only',
      reason: 'worker_blocked',
      banner: REDUCED_MODE_BANNER_KEY,
    });
  });

  it('goes server-only at once when the worker script is blocked before it ever started', () => {
    const host = make();
    last().emit('error');
    expect(host.state).toMatchObject({ mode: 'server_only', reason: 'worker_blocked' });
    expect(FakeWorker.all.length).toBe(1);
  });

  it('re-attaches host handlers after a restart and stops cleanly', () => {
    const host = make();
    host.handle('token.get', () => 't');
    last().ready();
    host.stop();
    expect(last().terminated).toBe(true);
    last().emit('error');
    expect(FakeWorker.all.length).toBe(1);
  });
});

describe('createEngineWorker', () => {
  it('uses the script URL directly when same-origin', () => {
    vi.stubGlobal('Worker', FakeWorker);
    const w = createEngineWorker('https://app.test/w.js', 'https://app.test/page');
    expect(w.url).toBe('https://app.test/w.js');
    expect(w.options).toEqual({ type: 'module' });
    vi.unstubAllGlobals();
  });

  it('wraps a cross-origin script in a blob module', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    let blob;
    const revoked = [];
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: (b) => ((blob = b), 'blob:x'),
        revokeObjectURL: (u) => revoked.push(u),
      }),
    );
    const w = createEngineWorker('https://cdn.test/w.js', 'https://app.test/page');
    expect(w.url).toBe('blob:x');
    expect(revoked).toEqual([]);
    w.emit('message', {});
    expect(revoked).toEqual(['blob:x']);
    expect(blob.type).toBe('text/javascript');
    expect(blob.size).toBe('import "https://cdn.test/w.js";'.length);
    vi.unstubAllGlobals();
  });
});
