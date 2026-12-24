// @vitest-environment jsdom
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useImeSafeEnter, isImeEnter } from './use-ime-safe-enter.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** @param {{ onEnter: (e: any) => void, options?: { allowShift?: boolean } }} p */
function Field({ onEnter, options }) {
  return <input data-testid="f" {...useImeSafeEnter(onEnter, options)} />;
}

let cleanup = () => {};
afterEach(() => cleanup());

/** @param {(e: any) => void} onEnter @param {{ allowShift?: boolean }} [options] */
function mount(onEnter, options) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(<Field onEnter={onEnter} options={options} />));
  cleanup = () => {
    act(() => root.unmount());
    host.remove();
  };
  return /** @type {HTMLInputElement} */ (host.querySelector('input'));
}

/** @param {HTMLElement} el @param {KeyboardEventInit} init */
const key = (el, init) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }));
  });
/** @param {HTMLElement} el @param {string} type */
const comp = (el, type) =>
  act(() => {
    el.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
  });

describe('useImeSafeEnter', () => {
  it('runs on a plain Enter and ignores other keys', () => {
    const fn = vi.fn();
    const el = mount(fn);
    key(el, {});
    act(() => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('ignores Enter while isComposing or keyCode 229', () => {
    const fn = vi.fn();
    const el = mount(fn);
    key(el, { isComposing: true });
    key(el, { keyCode: 229 });
    expect(fn).not.toHaveBeenCalled();
  });

  it('ignores Enter during composition, then the Safari keydown right after compositionend', () => {
    const fn = vi.fn();
    const el = mount(fn);
    comp(el, 'compositionstart');
    key(el, {});
    comp(el, 'compositionend');
    key(el, { isComposing: false });
    expect(fn).not.toHaveBeenCalled();
  });

  it('accepts Enter once the Safari tail window has passed', () => {
    expect(isImeEnter({ timeStamp: 1010 }, 1000)).toBe(true);
    expect(isImeEnter({ timeStamp: 1100 }, 1000)).toBe(false);
  });

  it('ignores Shift+Enter unless allowShift', () => {
    const fn = vi.fn();
    key(mount(fn), { shiftKey: true });
    expect(fn).not.toHaveBeenCalled();
    const fn2 = vi.fn();
    key(mount(fn2, { allowShift: true }), { shiftKey: true });
    expect(fn2).toHaveBeenCalledTimes(1);
  });
});

describe('useImeSafeEnter recovery and capture', () => {
  it('blur clears a composition whose compositionend never arrived', () => {
    const fn = vi.fn();
    const el = mount(fn);
    comp(el, 'compositionstart');
    key(el, {});
    expect(fn).not.toHaveBeenCalled();
    act(() => {
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    key(el, {});
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('stops an IME Enter from reaching wrapping React handlers, but not a real one', () => {
    const outer = vi.fn();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    act(() =>
      root.render(
        // biome-ignore lint/a11y/noStaticElementInteractions: probes that Enter bubbles to an outer handler
        <div onKeyDown={outer}>
          <Field onEnter={() => {}} />
        </div>,
      ),
    );
    cleanup = () => {
      act(() => root.unmount());
      host.remove();
    };
    const el = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    key(el, { isComposing: true });
    expect(outer).not.toHaveBeenCalled();
    key(el, {});
    expect(outer).toHaveBeenCalledTimes(1);
  });
});

describe('isImeEnter', () => {
  it('treats reads of nativeEvent.isComposing as composing', () => {
    expect(isImeEnter({ nativeEvent: { isComposing: true }, timeStamp: 9e9 }, -Infinity)).toBe(
      true,
    );
    expect(isImeEnter({ timeStamp: 9e9 }, -Infinity)).toBe(false);
  });
});
