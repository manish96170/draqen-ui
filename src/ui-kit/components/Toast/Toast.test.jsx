// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press } from '../../test/overlay.testkit.jsx';
import { Dialog } from '../Dialog/index.jsx';
import { ToastProvider, useToast } from './index.jsx';
import css from './Toast.css?dq';

/** @type {ReturnType<typeof useToast>} */
let api;
function Grab() {
  api = useToast();
  return <button type="button">App</button>;
}
const mount = () =>
  mountOverlay(
    <ToastProvider>
      <Grab />
    </ToastProvider>,
  );
const push = (/** @type {any} */ t) => act(() => api.push(t));
const tick = (/** @type {number} */ ms) => act(() => vi.advanceTimersByTime(ms));
const toasts = () => [...document.querySelectorAll('.dq-toast')];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it('renders in the layer root inside a named region, with status and alert groups that carry no aria-live', async () => {
    const { layer } = await mount();
    push({ title: 'Saved', kind: 'success' });
    const region = /** @type {HTMLElement} */ (document.querySelector('[role="region"]'));
    expect(layer.contains(region)).toBe(true);
    expect(region.getAttribute('aria-label')).toBe('Notifications');
    expect(region.hasAttribute('aria-live')).toBe(false);
    expect(region.querySelector('[role="status"] .dq-toast')?.textContent).toContain('Saved');
    push({ title: 'Failed', kind: 'error' });
    expect(region.querySelector('[role="alert"] .dq-toast')?.textContent).toContain('Failed');
    expect(
      document.querySelectorAll(
        '.dq-toast [role="status"], .dq-toast [role="alert"], .dq-toast[aria-live]',
      ).length,
    ).toBe(0);
  });

  it('auto-dismisses plain toasts after 5 s but never errors', async () => {
    await mount();
    push({ title: 'One' });
    push({ title: 'Bad', kind: 'error' });
    tick(4900);
    expect(toasts().length).toBe(2);
    tick(200);
    expect(toasts().length).toBe(1);
    tick(600000);
    expect(toasts()[0]?.textContent).toContain('Bad');
  });

  it('keeps an undo or action toast at least 8 s, even with a shorter durationMs', async () => {
    await mount();
    push({ title: 'Moved', undo: () => {}, durationMs: 1000 });
    tick(7900);
    expect(toasts().length).toBe(1);
    tick(200);
    expect(toasts().length).toBe(0);
  });

  it('pauses while hovered or focused and resumes with the time left (at least 2 s)', async () => {
    await mount();
    push({ title: 'Hello' });
    tick(4000);
    const region = /** @type {HTMLElement} */ (document.querySelector('[role="region"]'));
    act(() => {
      region.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
    tick(60000);
    expect(toasts().length).toBe(1);
    act(() => {
      region.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });
    tick(1900);
    expect(toasts().length).toBe(1);
    tick(200);
    expect(toasts().length).toBe(0);

    push({ title: 'Focus me', action: { label: 'Open', onPress: () => {} } });
    const btn = /** @type {HTMLElement} */ (document.querySelector('.dq-toast button'));
    focus(btn);
    tick(60000);
    expect(toasts().length).toBe(1);
    act(() => btn.blur());
    tick(8100);
    expect(toasts().length).toBe(0);
  });

  it('pauses while the page is hidden', async () => {
    await mount();
    push({ title: 'Hidden' });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => window.dispatchEvent(new Event('visibilitychange')));
    tick(30000);
    expect(toasts().length).toBe(1);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => window.dispatchEvent(new Event('visibilitychange')));
    tick(5100);
    expect(toasts().length).toBe(0);
  });

  it('runs undo from the translated button and dismisses; the action button too', async () => {
    await mount();
    const undo = vi.fn();
    const onPress = vi.fn();
    push({ title: 'Archived', undo });
    click(/** @type {Element} */ (toasts()[0]?.querySelector('button')));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(toasts().length).toBe(0);
    push({ title: 'Failed', kind: 'error', action: { label: 'Retry', onPress } });
    const b = [...(toasts()[0]?.querySelectorAll('button') ?? [])].find(
      (x) => x.textContent === 'Retry',
    );
    click(/** @type {Element} */ (b));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(toasts().length).toBe(0);
  });

  it('closes with the named dismiss button by click, Enter and Space, and returns focus to where it came from', async () => {
    const { host } = await mount();
    push({ title: 'One' });
    const app = /** @type {HTMLElement} */ (host.querySelector('button'));
    focus(app);
    const x = /** @type {HTMLElement} */ (
      document.querySelector('button[aria-label="Dismiss notification"]')
    );
    focus(x);
    press('Enter', x);
    expect(toasts().length).toBe(0);
    expect(document.activeElement).toBe(app);
    push({ title: 'Two' });
    const y = /** @type {HTMLElement} */ (
      document.querySelector('button[aria-label="Dismiss notification"]')
    );
    focus(y);
    press(' ', y);
    expect(toasts().length).toBe(0);
  });

  it('undoLast runs the newest undo once and reports whether there was one', async () => {
    await mount();
    let none = true;
    act(() => {
      none = api.undoLast();
    });
    expect(none).toBe(false);
    const a = vi.fn();
    const b = vi.fn();
    push({ title: 'A', undo: a });
    push({ title: 'B', undo: b });
    let done = false;
    act(() => {
      done = api.undoLast();
    });
    expect(done).toBe(true);
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
    expect(toasts().length).toBe(1);
  });

  it('shows at most three and queues the rest; the same id updates in place', async () => {
    await mount();
    for (const n of [1, 2, 3, 4]) push({ title: `T${n}`, durationMs: 0 });
    expect(toasts().length).toBe(3);
    act(() => api.dismiss(1));
    expect(toasts().map((t) => t.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('T4')]),
    );
    for (const n of [2, 3, 4]) act(() => api.dismiss(n));
    let id = 0;
    act(() => {
      id = api.push({ title: 'Moving', durationMs: 0 });
    });
    push({ id, title: 'Moved', durationMs: 0 });
    expect(toasts().filter((t) => t.textContent?.includes('Moved')).length).toBe(1);
    expect(toasts().filter((t) => t.textContent?.includes('Moving')).length).toBe(0);
  });

  it('restarts the timer when a toast is updated in place, with the new kind and action rules', async () => {
    await mount();
    let id = 0;
    act(() => {
      id = api.push({ title: 'Saving' });
    });
    tick(4000);
    push({ id, title: 'Failed', kind: 'error' });
    tick(600000);
    expect(toasts().length).toBe(1);
    const other = await act(async () => api.push({ title: 'Plain' }));
    tick(4000);
    push({ id: other, title: 'Plain 2', undo: () => {} });
    tick(4000);
    expect(toasts().some((t) => t.textContent?.includes('Plain 2'))).toBe(true);
    tick(4100);
    expect(toasts().some((t) => t.textContent?.includes('Plain 2'))).toBe(false);
  });

  it('shows errors even when three persistent errors are open, and undoLast reaches queued undos', async () => {
    await mount();
    for (const n of [1, 2, 3]) push({ title: `E${n}`, kind: 'error', body: 'b' });
    push({ title: 'Later', kind: 'error' });
    expect(toasts().some((t) => t.textContent?.includes('Later'))).toBe(true);
    const undo = vi.fn();
    push({ title: 'Undoable', undo });
    let done = false;
    act(() => {
      done = api.undoLast();
    });
    expect(done).toBe(true);
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it('does not reuse an explicit id for a generated one', async () => {
    await mount();
    push({ id: 1, title: 'Explicit', durationMs: 0 });
    let gen = 0;
    act(() => {
      gen = api.push({ title: 'Generated', durationMs: 0 });
    });
    expect(gen).not.toBe(1);
    expect(toasts().length).toBe(2);
  });

  it('returns focus when a focused toast control is removed by dismiss or undoLast', async () => {
    const { host } = await mount();
    const app = /** @type {HTMLElement} */ (host.querySelector('button'));
    push({ title: 'U', undo: () => {} });
    focus(app);
    focus(/** @type {HTMLElement} */ (document.querySelector('.dq-toast button')));
    act(() => {
      api.undoLast();
    });
    expect(document.activeElement).toBe(app);
    let id = 0;
    act(() => {
      id = api.push({ title: 'D', durationMs: 0 });
    });
    focus(/** @type {HTMLElement} */ (document.querySelector('.dq-toast button')));
    act(() => api.dismiss(id));
    expect(document.activeElement).toBe(app);
  });

  it('keeps focus in a toast control while a modal dialog is open, and the region is not hidden', async () => {
    const { layer } = await mountOverlay(
      <ToastProvider>
        <Grab />
        <Dialog defaultOpen title="Edit">
          <input aria-label="Name" />
        </Dialog>
      </ToastProvider>,
    );
    push({ title: 'Saved', undo: () => {} });
    const region = /** @type {HTMLElement} */ (document.querySelector('[role="region"]'));
    expect(layer.contains(region)).toBe(true);
    expect(region.closest('[aria-hidden="true"], [inert]')).toBeNull();
    const btn = /** @type {HTMLElement} */ (region.querySelector('button'));
    focus(btn);
    press('Tab', btn);
    expect(document.activeElement).toBe(btn);
    expect(region.contains(document.activeElement)).toBe(true);
  });

  it('has no axe violations and its CSS honours reduced motion, forced colors and logical sides', async () => {
    vi.useRealTimers();
    const { layer } = await mount();
    push({ title: 'Saved', body: 'Details', undo: () => {} });
    push({ title: 'Failed', kind: 'error' });
    expect(await axeViolations(layer)).toEqual([]);
    expect(css.shadow).toMatch(/prefers-reduced-motion[\s\S]*animation:dq-toast-fade/);
    expect(css.shadow).toMatch(/forced-colors:active/);
    expect(css.shadow).toContain('border-inline-start');
    expect(css.shadow).not.toMatch(/(^|[;{\s])(position|top|left|right|bottom|inset)\s*:/);
  });

  it('is inert outside a provider', async () => {
    const { host } = await (async () => {
      const r = await mountOverlay(<Grab />);
      return r;
    })();
    expect(api.push({ title: 'x' })).toBe(0);
    expect(api.undoLast()).toBe(false);
    expect(host).toBeTruthy();
  });
});
