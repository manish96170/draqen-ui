import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceOnce, findTarget, waitForTarget } from './tour-targets.js';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

/** @param {string} tag @param {string} id */
const mk = (tag, id) => {
  const el = document.createElement(tag);
  el.setAttribute('data-tour-id', id);
  return el;
};

describe('tour targets', () => {
  it('finds by data-tour-id in a shadow root, not in the document', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    root.append(mk('button', 'a.b.c'));
    expect(findTarget(root, 'a.b.c')?.tagName).toBe('BUTTON');
    expect(findTarget(document, 'a.b.c')).toBeNull();
  });

  it('waits for a target that appears later', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const p = waitForTarget(root, 'a.b.late');
    root.append(mk('i', 'a.b.late'));
    expect((await p)?.tagName).toBe('I');
  });

  it('resolves null on timeout and on abort', async () => {
    vi.useFakeTimers();
    const root = document.createElement('div');
    const p = waitForTarget(root, 'a.b.none', { timeout: 100 });
    vi.advanceTimersByTime(101);
    expect(await p).toBeNull();
    const ac = new AbortController();
    const q = waitForTarget(root, 'a.b.none', { signal: ac.signal });
    ac.abort();
    expect(await q).toBeNull();
  });

  it('advanceOnce fires once and can be stopped', () => {
    const el = document.createElement('button');
    const fn = vi.fn();
    advanceOnce(el, 'click', fn);
    el.click();
    el.click();
    expect(fn).toHaveBeenCalledTimes(1);
    const g = vi.fn();
    advanceOnce(el, 'click', g)();
    el.click();
    expect(g).not.toHaveBeenCalled();
  });
});
