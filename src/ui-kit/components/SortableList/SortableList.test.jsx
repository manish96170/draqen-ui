// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { click, focus, press } from '../../test/overlay.testkit.jsx';
import { SortableList } from './index.jsx';

const base = ['A', 'B', 'C'].map((n) => ({ id: n, label: n }));
const onReorder = vi.fn();
function Demo() {
  const [items, setItems] = useState(base);
  return (
    <SortableList
      label="Statuses"
      items={items}
      renderItem={(i) => i.label}
      onReorder={(next, m) => {
        onReorder(m);
        setItems(next);
      }}
    />
  );
}
const order = (/** @type {HTMLElement} */ h) =>
  [...h.querySelectorAll('.dq-sortable__body')].map((n) => n.textContent).join('');

describe('SortableList', () => {
  it('moves with Alt+Arrow, keeps focus and announces', async () => {
    const host = await mountKit(<Demo />);
    const li = /** @type {HTMLElement} */ (host.querySelector('li'));
    focus(li);
    press('ArrowDown', li, { altKey: true });
    expect(order(host)).toBe('BAC');
    expect(onReorder).toHaveBeenLastCalledWith({ id: 'A', from: 0, to: 1 });
    expect(document.activeElement?.textContent).toContain('A');
    await act(() => new Promise((r) => setTimeout(r, 600)));
    expect(host.querySelector('[role="status"]')?.textContent).toContain(
      'Moved A to position 2 of 3',
    );
  });

  it('lifts with Space, moves with arrows, cancels with Escape', async () => {
    const host = await mountKit(<Demo />);
    const li = /** @type {HTMLElement} */ (host.querySelector('li'));
    focus(li);
    press(' ', li);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Picked up A');
    press('ArrowDown');
    press('Escape');
    expect(order(host)).toBe('ABC');
  });

  it('has Move up / down buttons that reorder and are disabled at the ends', async () => {
    const host = await mountKit(<Demo />);
    const down = /** @type {HTMLElement} */ (
      host.querySelector('button[aria-label="Move A down"]')
    );
    expect(host.querySelector('button[aria-label="Move A up"]')?.hasAttribute('disabled')).toBe(
      true,
    );
    click(down);
    expect(order(host)).toBe('BAC');
  });

  it('exposes position and has no axe violations', async () => {
    const host = await mountKit(<Demo />);
    expect(host.querySelectorAll('li')[1].getAttribute('aria-posinset')).toBe('2');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('shows the empty text', async () => {
    const host = await mountKit(
      <SortableList label="x" items={[]} onReorder={() => {}} renderItem={() => null} />,
    );
    expect(host.textContent).toBe('Nothing to show');
  });
});

describe('SortableList pointer drag', () => {
  it('measures rows once per drag, not on every pointermove, and picks the drop slot', async () => {
    const host = await mountKit(<Demo />);
    const lis = [...host.querySelectorAll('li')];
    const spies = lis.map((li, i) => {
      const fn = vi.fn(() => /** @type {any} */ ({ top: i * 40, bottom: i * 40 + 40, height: 40 }));
      li.getBoundingClientRect = fn;
      return fn;
    });
    const grip = /** @type {HTMLElement} */ (lis[0].querySelector('.dq-sortable__grip'));
    const fire = (/** @type {string} */ t, /** @type {number} */ y) =>
      act(() => {
        grip.dispatchEvent(
          Object.assign(new MouseEvent(t, { bubbles: true, clientY: y, button: 0 }), {
            pointerId: 1,
          }),
        );
      });
    fire('pointerdown', 20);
    const after = spies.map((s) => s.mock.calls.length);
    for (const y of [30, 50, 70, 90]) fire('pointermove', y);
    expect(spies.map((s) => s.mock.calls.length)).toEqual(after);
    fire('pointerup', 90);
    expect(order(host)).toBe('BCA');
  });
});

describe('edge autoscroll', () => {
  it('ramps the speed inside the 48 px band and is 0 elsewhere', async () => {
    const { edgeSpeed } = await import('./autoscroll.js');
    const box = { top: 100, bottom: 500 };
    expect(edgeSpeed(300, box)).toBe(0);
    expect(edgeSpeed(100, box)).toBeLessThan(0);
    expect(edgeSpeed(500, box)).toBeGreaterThan(0);
    expect(Math.abs(edgeSpeed(104, box))).toBeGreaterThan(Math.abs(edgeSpeed(140, box)));
  });
});
