// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './Checkbox.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Checkbox } from './index.jsx';

const input = (/** @type {HTMLElement} */ host) =>
  /** @type {HTMLInputElement} */ (host.querySelector('input'));

describe('Checkbox', () => {
  it('toggles and reports the new value', async () => {
    const onChange = vi.fn();
    const host = await mountKit(<Checkbox label="Agree" onChange={onChange} />);
    act(() => input(host).click());
    expect(onChange).toHaveBeenCalledWith(true);
    expect(host.textContent).toBe('Agree');
  });

  it('is controlled', async () => {
    const host = await mountKit(<Checkbox label="Agree" checked onChange={() => {}} />);
    expect(input(host).checked).toBe(true);
  });

  it('exposes the mixed state', async () => {
    const host = await mountKit(<Checkbox label="All" indeterminate />);
    expect(input(host).indeterminate).toBe(true);
    expect(host.querySelector('.dq-check')?.hasAttribute('data-indeterminate')).toBe(true);
  });

  it('ignores clicks when disabled or read-only', async () => {
    const onChange = vi.fn();
    const host = await mountKit(
      <>
        <Checkbox label="A" disabled onChange={onChange} />
        <Checkbox label="B" readOnly onChange={onChange} />
      </>,
    );
    for (const el of host.querySelectorAll('input')) act(() => el.click());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('has no axe violations (labelled, aria-label only, invalid)', async () => {
    const host = await mountKit(
      <>
        <Checkbox label="Agree" />
        <Checkbox aria-label="Select row" />
        <Checkbox label="Bad" invalid />
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('Checkbox styles', () => {
  it('has a hit area of --dq-hit-min and a forced-colors fallback', () => {
    expect(css.shadow).toMatch(/\.dq-check\s*\{[^}]*min-height:\s*var\(--dq-hit-min\)/);
    expect(css.shadow).toMatch(/\.dq-check\s*\{[^}]*min-width:\s*var\(--dq-hit-min\)/);
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
    expect(css.shadow).not.toMatch(/position\s*:/);
  });
});
