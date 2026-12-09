import { Component, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKeymap } from './keymap.js';
import { KeymapProvider, useKeyScope, useKeymap, useShortcut } from './react.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => document.body.replaceChildren());

/** @param {import('react').ReactElement} ui @param {ReturnType<typeof createKeymap>} keymap */
async function mount(ui, keymap) {
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <KeymapProvider keymap={keymap} root={container}>
        {ui}
      </KeymapProvider>,
    ),
  );
  return { container, root };
}
const press = (/** @type {Element} */ el, /** @type {KeyboardEventInit} */ init) =>
  act(
    async () =>
      void el.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init }),
      ),
  );

describe('keymap react bindings', () => {
  it('useShortcut binds while mounted and follows `enabled`', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'x', keys: ['q'] }]);
    const fn = vi.fn();
    /** @param {{ on: boolean }} p */
    const Probe = ({ on }) => (useShortcut('x', fn, { enabled: on }), (<button>b</button>));
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    const tree = (/** @type {boolean} */ on) => (
      <KeymapProvider keymap={keymap} root={container}>
        <Probe on={on} />
      </KeymapProvider>
    );
    await act(async () => root.render(tree(true)));
    const b = /** @type {Element} */ (container.querySelector('button'));
    await press(b, { key: 'q' });
    expect(fn).toHaveBeenCalledTimes(1);
    await act(async () => root.render(tree(false)));
    await press(b, { key: 'q' });
    expect(fn).toHaveBeenCalledTimes(1);
    await act(async () => root.unmount());
    expect(
      keymap.handle(
        /** @type {any} */ ({
          key: 'q',
          code: '',
          composedPath: () => [],
          preventDefault() {},
          stopPropagation() {},
        }),
      ),
    ).toBe(false);
  });

  it('useKeyScope activates a scope while mounted', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'l', keys: ['s'], scope: 'list' }]);
    const fn = vi.fn();
    keymap.bind('l', fn);
    const List = () => (useKeyScope('list'), (<button>l</button>));
    const { container, root } = await mount(<List />, keymap);
    await press(/** @type {Element} */ (container.querySelector('button')), { key: 's' });
    expect(fn).toHaveBeenCalledTimes(1);
    await act(async () => root.unmount());
    expect(
      keymap.handle(
        /** @type {any} */ ({
          key: 's',
          code: '',
          composedPath: () => [],
          preventDefault() {},
          stopPropagation() {},
        }),
      ),
    ).toBe(false);
  });

  it('only sees keys that happen inside the root', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'x', keys: ['q'] }]);
    const fn = vi.fn();
    keymap.bind('x', fn);
    await mount(<span />, keymap);
    await press(document.body, { key: 'q' });
    expect(fn).not.toHaveBeenCalled();
  });

  it('useKeymap outside a provider throws', async () => {
    const Bad = () => (useKeymap(), null);
    /** @type {unknown[]} */
    const errors = [];
    class Boundary extends Component {
      state = { failed: false };
      static getDerivedStateFromError() {
        return { failed: true };
      }
      componentDidCatch(/** @type {unknown} */ e) {
        errors.push(e);
      }
      render() {
        return this.state.failed ? null : this.props.children;
      }
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const root = createRoot(document.createElement('div'));
    await act(async () =>
      root.render(
        <Boundary>
          <Bad />
        </Boundary>,
      ),
    );
    spy.mockRestore();
    expect(String(errors[0])).toMatch(/KeymapProvider/);
  });
});
