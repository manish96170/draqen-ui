import { expect, it, vi } from 'vitest';
import * as history from './history-store.js';
import { recordHistory } from './history-recorder.js';

it('exposes failure, retains at most 100 states and retries with a distinct import', async () => {
  let state = /** @type {any} */ ({ status: 'ok', path: '/0', search: '', hash: '', title: '0' });
  let listener = () => {};
  const off = vi.fn();
  const router = {
    getState: () => state,
    navigate: vi.fn(async () => true),
    subscribe: (/** @type {() => void} */ fn) => ((listener = fn), off),
  };
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(history);
  const ready = vi.fn();
  const dispose = recordHistory(router, undefined, ready, load);
  await vi.waitFor(() => expect(ready).toHaveBeenCalledWith(null));
  for (let i = 1; i <= 110; i++) {
    state = { ...state, path: `/${i}`, title: String(i) };
    listener();
  }
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2), { timeout: 2000 });
  expect(load.mock.calls[1][0]).toBe(true);
  await vi.waitFor(() => expect(ready.mock.calls.at(-1)?.[0]).toBeTruthy());
  const stack = ready.mock.calls.at(-1)?.[0].getSnapshot().stack;
  expect(stack).toHaveLength(100);
  expect(stack[0].path).toBe('/11');
  expect(stack.at(-1).path).toBe('/110');
  dispose();
});

it('exposes terminal failure and cancels retries on disposal', async () => {
  vi.useFakeTimers();
  try {
    const off = vi.fn();
    const router = /** @type {any} */ ({
      getState: () => ({ status: 'idle' }),
      subscribe: () => off,
    });
    const load = vi.fn().mockRejectedValue(new Error('offline'));
    const ready = vi.fn();
    const dispose = recordHistory(router, undefined, ready, load);
    await vi.advanceTimersByTimeAsync(500);
    expect(load).toHaveBeenCalledTimes(2);
    expect(ready).toHaveBeenCalledTimes(2);
    expect(ready).toHaveBeenLastCalledWith(null);
    dispose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(load).toHaveBeenCalledTimes(2);
    expect(off).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});
