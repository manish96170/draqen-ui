import { act } from 'react';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { mountKit } from './mount.testkit.jsx';

// jsdom has no CSS.escape, which React Aria's popover calls.
globalThis.CSS ??= /** @type {any} */ ({});
globalThis.CSS.escape ??= (/** @type {string} */ v) => v.replace(/[^\w-]/g, '\\$&');

/** Mounts with a layer root like the app's: overlays must land in it, not in body. @param {import('react').ReactNode} node */
export async function mountOverlay(node) {
  const layer = document.createElement('div');
  layer.setAttribute('data-dq-layer-root', '');
  document.body.append(layer);
  const host = await mountKit(<PortalProvider getContainer={() => layer}>{node}</PortalProvider>);
  return { host, layer };
}

/** A real key press: keydown then keyup on the focused element (or `el`). @param {string} k @param {Element} [el] @param {KeyboardEventInit} [init] */
export const press = (k, el = /** @type {Element} */ (document.activeElement), init = {}) =>
  act(() => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
    );
    el.dispatchEvent(
      new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true, ...init }),
    );
  });

/** @param {HTMLElement} el */
export const focus = (el) => act(() => el.focus());

/** Click as a user would: pointer events then click. @param {Element} el */
export const click = (el) =>
  act(() => {
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(
        new MouseEvent(t, { bubbles: true, cancelable: true, button: 0, detail: 1 }),
      );
  });

/** Lets React Aria's focus restore (it waits one animation frame) finish. */
export const settle = () =>
  act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
  });
