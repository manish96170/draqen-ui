// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './VirtualList.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { focus, press } from '../../test/overlay.testkit.jsx';
import { VirtualList } from './index.jsx';

const rows = (/** @type {HTMLElement} */ h) => [...h.querySelectorAll('[data-row]')];
const List = (/** @type {any} */ p) => (
  <VirtualList label="Rows" count={1000} rowHeight={32} renderRow={(i) => `Row ${i}`} {...p} />
);

describe('VirtualList', () => {
  it('mounts only a window and exposes position', async () => {
    const host = await mountKit(<List />);
    const r = rows(host);
    expect(r.length).toBeGreaterThan(5);
    expect(r.length).toBeLessThan(60);
    expect(r[0].getAttribute('role')).toBe('option');
    expect(r[3].getAttribute('aria-setsize')).toBe('1000');
    expect(r[3].getAttribute('aria-posinset')).toBe('4');
  });

  it('has one tab stop and moves it with real key events, keeping focus', async () => {
    const onActive = vi.fn();
    const host = await mountKit(<List onActiveChange={onActive} />);
    const first = /** @type {HTMLElement} */ (rows(host)[0]);
    expect(rows(host).filter((r) => r.getAttribute('tabindex') === '0')).toHaveLength(1);
    focus(first);
    press('ArrowDown');
    press('ArrowDown');
    expect(onActive).toHaveBeenLastCalledWith(2);
    expect(document.activeElement?.getAttribute('data-row')).toBe('2');
    press('End');
    expect(document.activeElement?.getAttribute('data-row')).toBe('999');
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');
    press('Home');
    expect(document.activeElement?.getAttribute('data-row')).toBe('0');
  });

  it('keeps the active row mounted when the window is elsewhere', async () => {
    const host = await mountKit(<List activeIndex={500} />);
    expect(host.querySelector('[data-row="500"]')).not.toBeNull();
  });

  it('uses rowindex for rowgroup (grid) rows, offset by the header', async () => {
    const host = await mountKit(<List role="rowgroup" rowOffset={1} />);
    expect(rows(host)[0].getAttribute('role')).toBe('row');
    expect(rows(host)[0].getAttribute('aria-rowindex')).toBe('2');
  });

  it('shows translated empty and loading states', async () => {
    const e = await mountKit(<List count={0} />);
    expect(e.textContent).toBe('Nothing to show');
    const l = await mountKit(<List loading />);
    expect(l.querySelector('[aria-busy="true"]')?.textContent).toBe('Loading');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<List />);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('ships no positioning and focus that survives selection', () => {
    expect(css.shadow).not.toMatch(/(^|[;{\s])(position|top|left|inset)\s*:/m);
    expect(css.shadow).toMatch(/\.dq-vl__row:focus-visible/);
    expect(css.shadow).toMatch(/forced-colors/);
  });

  it('tracks the active row by key and keeps focus when data is inserted above it', async () => {
    /** @type {(fn: (l: string[]) => string[]) => void} */
    let change = () => {};
    const Keyed = () => {
      const [ids, setIds] = useState(Array.from({ length: 300 }, (_, i) => `id${i}`));
      change = setIds;
      return (
        <VirtualList
          label="Rows"
          count={ids.length}
          rowHeight={32}
          rowKey={(i) => ids[i]}
          renderRow={(i) => ids[i]}
        />
      );
    };
    const host = await mountKit(<Keyed />);
    focus(/** @type {HTMLElement} */ (host.querySelector('[data-row="2"]')));
    expect(document.activeElement?.textContent).toBe('id2');
    act(() => change((l) => ['new0', 'new1', ...l]));
    expect(document.activeElement?.textContent).toBe('id2');
    expect(document.activeElement?.getAttribute('data-row')).toBe('4');
    expect(document.activeElement?.getAttribute('tabindex')).toBe('0');
    act(() => change((l) => l.filter((x) => x !== 'id0' && x !== 'new0')));
    expect(document.activeElement?.textContent).toBe('id2');
  });

  it('scrolls the window and keeps the active row mounted and focusable', async () => {
    const host = await mountKit(<List />);
    const box = /** @type {HTMLElement} */ (host.querySelector('.dq-vl'));
    focus(/** @type {HTMLElement} */ (host.querySelector('[data-row="0"]')));
    Object.defineProperty(box, 'clientHeight', { configurable: true, value: 320 });
    box.scrollTop = 32 * 400;
    await act(async () => {
      box.dispatchEvent(new Event('scroll'));
      await new Promise((r) => requestAnimationFrame(r));
    });
    expect(host.querySelector('[data-row="400"]')).not.toBeNull();
    const kept = host.querySelector('[data-row="0"]');
    expect(kept?.getAttribute('tabindex')).toBe('0');
    expect(rows(host).length).toBeLessThan(60);
  });
});
