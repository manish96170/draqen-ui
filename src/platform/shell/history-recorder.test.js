import { afterEach, expect, it, vi } from 'vitest';
import * as history from './history-store.js';
import { recordHistory } from './history-recorder.js';

afterEach(() => vi.restoreAllMocks());

it('replays early committed states in order with their original timestamps', async () => {
  let finish = /** @type {(m: typeof history) => void} */ (() => {});
  const load = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  let state = /** @type {any} */ ({ status: 'ok', path: '/a', search: '', hash: '', title: 'A' });
  let listener = () => {};
  const off = vi.fn();
  const router = {
    getState: () => state,
    navigate: vi.fn(async () => true),
    subscribe: (/** @type {() => void} */ fn) => ((listener = fn), off),
  };
  const clock = vi.spyOn(Date, 'now').mockReturnValue(10);
  const ready = vi.fn();
  const dispose = recordHistory(router, undefined, ready, load);
  clock.mockReturnValue(20);
  state = { ...state, path: '/b', title: 'B' };
  listener();
  clock.mockReturnValue(30);
  state = { ...state, path: '/c', title: 'C' };
  listener();
  finish(history);
  await vi.waitFor(() => expect(ready).toHaveBeenCalledOnce());
  expect(ready.mock.calls[0][0].getSnapshot().stack).toEqual([
    { path: '/a', title: 'A', at: 10 },
    { path: '/b', title: 'B', at: 20 },
    { path: '/c', title: 'C', at: 30 },
  ]);
  clock.mockReturnValue(40);
  state = { ...state, path: '/d', title: 'D' };
  listener();
  expect(ready.mock.calls[0][0].getSnapshot().stack.at(-1)).toEqual({
    path: '/d',
    title: 'D',
    at: 40,
  });
  dispose();
  expect(off).toHaveBeenCalledOnce();
});

it('does not start a store after disposal while the chunk is pending', async () => {
  let finish = /** @type {(m: typeof history) => void} */ (() => {});
  const load = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const off = vi.fn();
  const router = /** @type {any} */ ({
    getState: () => ({ status: 'idle' }),
    subscribe: () => off,
    navigate: vi.fn(),
  });
  const ready = vi.fn();
  recordHistory(router, undefined, ready, load)();
  finish(history);
  await Promise.resolve();
  expect(ready).not.toHaveBeenCalled();
  expect(off).toHaveBeenCalledOnce();
});
