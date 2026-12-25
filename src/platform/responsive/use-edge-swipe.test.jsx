// @vitest-environment jsdom
import { act, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useEdgeSwipe } from './use-edge-swipe.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => document.body.replaceChildren());

/** @param {{ onOpen: () => void, enabled?: boolean }} props */
function Probe({ onOpen, enabled = true }) {
  const ref = useRef(/** @type {HTMLSpanElement | null} */ (null));
  useEdgeSwipe(ref, onOpen, enabled);
  return <span ref={ref} />;
}

/** @param {Partial<{ onOpen: () => void, enabled: boolean, dir: string }>} o */
function mount({ onOpen = vi.fn(), enabled = true, dir = 'ltr' } = {}) {
  const shell = document.body.appendChild(document.createElement('div'));
  shell.setAttribute('data-dq-shell', '');
  shell.style.direction = dir;
  shell.getBoundingClientRect = () => /** @type {any} */ ({ left: 0, right: 400 });
  const root = createRoot(shell);
  act(() => root.render(<Probe onOpen={onOpen} enabled={enabled} />));
  return { shell, onOpen };
}

/** @param {Element} el @param {string} type @param {[number, number]} at @param {string} [pointerType] */
function fire(el, type, [x, y], pointerType = 'touch') {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.assign(e, { pointerId: 1, pointerType, isPrimary: true });
  act(() => void el.dispatchEvent(e));
}

describe('useEdgeSwipe', () => {
  it('opens on a touch drag that starts at the start edge and moves inwards', () => {
    const { shell, onOpen } = mount();
    fire(shell, 'pointerdown', [5, 100]);
    fire(shell, 'pointermove', [30, 102]);
    expect(onOpen).not.toHaveBeenCalled();
    fire(shell, 'pointermove', [70, 104]);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('mirrors in RTL: the edge is the right one and inwards is leftwards', () => {
    const { shell, onOpen } = mount({ dir: 'rtl' });
    fire(shell, 'pointerdown', [5, 100]);
    fire(shell, 'pointermove', [-60, 100]);
    expect(onOpen).not.toHaveBeenCalled();
    fire(shell, 'pointerdown', [395, 100]);
    fire(shell, 'pointermove', [340, 100]);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['starts away from the edge', 'touch', 100, 100, 200, 100],
    ['is made with a mouse', 'mouse', 5, 100, 100, 100],
    ['is mostly vertical', 'touch', 5, 100, 55, 200],
    ['goes outwards', 'touch', 5, 100, -50, 100],
  ])('ignores a drag that %s', (...row) => {
    const [, type, x0, y0, x1, y1] =
      /** @type {[string, string, number, number, number, number]} */ (row);
    const { shell, onOpen } = mount();
    fire(shell, 'pointerdown', [x0, y0], type);
    fire(shell, 'pointermove', [x1, y1], type);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('yields to a sideways scroller', () => {
    const { shell, onOpen } = mount();
    const strip = shell.appendChild(document.createElement('div'));
    strip.style.overflowX = 'auto';
    Object.defineProperty(strip, 'scrollWidth', { value: 900 });
    Object.defineProperty(strip, 'clientWidth', { value: 400 });
    fire(strip, 'pointerdown', [5, 100]);
    fire(strip, 'pointermove', [80, 100]);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('does nothing while disabled (the drawer is open)', () => {
    const { shell, onOpen } = mount({ enabled: false });
    fire(shell, 'pointerdown', [5, 100]);
    fire(shell, 'pointermove', [80, 100]);
    expect(onOpen).not.toHaveBeenCalled();
  });
});
