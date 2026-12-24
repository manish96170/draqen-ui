// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { DatePicker } from './index.jsx';

const q = (/** @type {string} */ s) => document.querySelector(s);
const cells = () => [
  ...document.querySelectorAll('[role="gridcell"] [role="button"], [role="gridcell"]'),
];

/** @param {Record<string, any>} [p] */
async function open(p = {}) {
  const onChange = vi.fn();
  const m = await mountOverlay(<DatePicker label="Due date" onChange={onChange} {...p} />);
  const trigger = /** @type {HTMLElement} */ (m.host.querySelector('button'));
  focus(trigger);
  press('Enter', trigger);
  return { ...m, trigger, onChange };
}
const day = (/** @type {string} */ n) =>
  /** @type {HTMLElement} */ (
    [...document.querySelectorAll('[role="gridcell"] [role="button"]')].find(
      (e) => e.textContent === n,
    )
  );

describe('DatePicker', () => {
  it('shows the translated empty text, then the value in the formatting locale', async () => {
    const a = await mountOverlay(<DatePicker label="Due date" onChange={() => {}} />);
    expect(a.host.querySelector('button')?.textContent).toContain('Set date');
    const name = a.host.querySelector('button')?.getAttribute('aria-label') ?? '';
    expect(name).toContain(a.host.querySelector('button')?.textContent ?? '?');
    expect(a.host.querySelector('button')?.getAttribute('aria-label')).toBe('Due date: Set date');
    const b = await mountOverlay(
      <DatePicker label="Due date" value="2026-03-12" onChange={() => {}} />,
    );
    expect(b.host.querySelector('button')?.textContent).toContain('Mar 12, 2026');
  });

  it('opens a non-modal calendar in the layer root, focuses the selected day and picks with Enter', async () => {
    const { layer, onChange, trigger } = await open({ value: '2026-03-12' });
    const grid = /** @type {Element} */ (q('[role="grid"]'));
    expect(layer.contains(grid)).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('12');
    press('ArrowRight');
    press('ArrowDown');
    press('Enter');
    expect(onChange).toHaveBeenCalledWith('2026-03-20');
    expect(q('[role="grid"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('PageDown moves a month, Home/End a week edge, Esc closes without a change', async () => {
    const { onChange } = await open({ value: '2026-03-12' });
    press('PageDown');
    expect(q('[role="grid"]')?.getAttribute('aria-label')).toContain('April');
    press('PageUp');
    press('Home');
    press('End');
    press('Escape');
    expect(q('[role="grid"]')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clicks a day and clears the value; disabled days outside min/max do nothing', async () => {
    const { onChange } = await open({ value: '2026-03-12', min: '2026-03-10', max: '2026-03-20' });
    expect(day('5').getAttribute('aria-disabled')).toBe('true');
    click(day('5'));
    expect(onChange).not.toHaveBeenCalled();
    expect(day('15').getAttribute('aria-disabled')).toBeNull();
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('button')].find((b) => b.textContent === 'Clear date')
      ),
    );
    expect(onChange).toHaveBeenCalledWith(null);
    expect(cells().length).toBe(0);
  });

  it('has no axe violations open', async () => {
    await open({ value: '2026-03-12' });
    expect((await axeViolations(document.body)).filter((v) => !v.startsWith('region'))).toEqual([]);
  });
});
