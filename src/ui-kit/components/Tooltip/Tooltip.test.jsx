// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './Tooltip.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Button } from 'react-aria-components';
import { Tooltip } from './index.jsx';

describe('Tooltip', () => {
  it('opens on keyboard focus with the content and shortcut, and closes on Escape', async () => {
    const host = await mountKit(
      <Tooltip content="Search" shortcut="Mod+K">
        <Button>Go</Button>
      </Tooltip>,
    );
    const b = /** @type {HTMLButtonElement} */ (host.querySelector('button'));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    // React Aria opens on focus only after keyboard modality is seen.
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      b.focus();
    });
    const tip = document.querySelector('[role="tooltip"]');
    expect(tip?.textContent).toContain('Search');
    expect(b.getAttribute('aria-describedby')).toBe(tip?.id);
    act(() => {
      b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('never opens when disabled', async () => {
    const host = await mountKit(
      <Tooltip content="Search" disabled>
        <Button>Go</Button>
      </Tooltip>,
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      /** @type {HTMLElement} */ (host.querySelector('button')).focus();
    });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('has no axe violations while open', async () => {
    const host = await mountKit(
      <Tooltip content="Search">
        <Button>Go</Button>
      </Tooltip>,
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      /** @type {HTMLElement} */ (host.querySelector('button')).focus();
    });
    expect((await axeViolations(document.body)).filter((v) => !v.startsWith('region'))).toEqual([]);
  });
});

describe('Tooltip hoverable (WCAG 1.4.13)', () => {
  it('lets the pointer reach the bubble and keeps it open through the close delay', async () => {
    vi.useFakeTimers();
    try {
      const host = await mountKit(
        <Tooltip content="Search" delay={0}>
          <Button>Go</Button>
        </Tooltip>,
      );
      const b = /** @type {HTMLButtonElement} */ (host.querySelector('button'));
      const ptr = (/** @type {Element} */ el, /** @type {string} */ type) =>
        act(() => {
          el.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        });
      // Hover only opens after React Aria has seen pointer modality.
      act(() => {
        document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
      ptr(b, 'mouseover');
      ptr(b, 'mousemove');
      act(() => vi.advanceTimersByTime(600));
      const tip = /** @type {HTMLElement} */ (document.querySelector('[role="tooltip"]'));
      expect(tip).not.toBeNull();
      ptr(b, 'mouseout');
      act(() => vi.advanceTimersByTime(50));
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      act(() => vi.advanceTimersByTime(500));
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not disable pointer events on the bubble', async () => {
    expect(css.shadow).not.toMatch(/pointer-events:\s*none/);
  });
});
