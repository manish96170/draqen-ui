import { describe, expect, it, vi } from 'vitest';
import { createTourMachine, resolveSteps } from './tour-machine.js';

describe('tour machine', () => {
  it('walks forward, back and finishes', () => {
    const m = createTourMachine({ total: 3 });
    expect(m.getState().status).toBe('idle');
    m.next();
    expect(m.getState().status).toBe('idle');
    m.start();
    expect(m.getState()).toMatchObject({ status: 'running', index: 0 });
    m.back();
    expect(m.getState().index).toBe(0);
    m.next();
    m.next();
    expect(m.getState().index).toBe(2);
    m.next();
    expect(m.getState().status).toBe('done');
    m.next();
    expect(m.getState().status).toBe('done');
  });

  it('pauses, resumes, and dismisses; dismissed is final', () => {
    const m = createTourMachine({ total: 2 });
    m.start();
    m.pause();
    expect(m.getState().status).toBe('paused');
    m.resume();
    expect(m.getState().status).toBe('running');
    m.close();
    expect(m.getState().status).toBe('dismissed');
    m.start();
    m.next();
    expect(m.getState().status).toBe('dismissed');
  });

  it('an empty tour is done at once', () => {
    const m = createTourMachine({ total: 0 });
    m.start();
    expect(m.getState().status).toBe('done');
  });

  it('notifies subscribers only on change, and unsubscribes', () => {
    const m = createTourMachine({ total: 2 });
    const fn = vi.fn();
    const off = m.subscribe(fn);
    m.start();
    m.back();
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    m.next();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('skip behaves like next', () => {
    const m = createTourMachine({ total: 2 });
    m.start();
    m.skip();
    expect(m.getState().index).toBe(1);
  });

  it('drops steps whose predicate is false', () => {
    const steps = [{ n: 1 }, { n: 2 }, { n: 3 }];
    expect(
      resolveSteps(steps, 2, (s, c) => s.n <= /** @type {number} */ (c)).map((s) => s.n),
    ).toEqual([1, 2]);
    expect(resolveSteps(steps)).toHaveLength(3);
  });
});
