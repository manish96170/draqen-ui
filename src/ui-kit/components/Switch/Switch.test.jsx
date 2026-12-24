// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './Switch.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Switch } from './index.jsx';

const input = (/** @type {HTMLElement} */ host) =>
  /** @type {HTMLInputElement} */ (host.querySelector('input'));

describe('Switch', () => {
  it('has role switch, toggles and reports the value', async () => {
    const onChange = vi.fn();
    const host = await mountKit(<Switch label="Alerts" onChange={onChange} />);
    expect(input(host).getAttribute('role')).toBe('switch');
    act(() => input(host).click());
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('is controlled', async () => {
    const host = await mountKit(<Switch label="Alerts" checked onChange={() => {}} />);
    expect(input(host).checked).toBe(true);
  });

  it('ignores clicks when disabled or read-only', async () => {
    const onChange = vi.fn();
    const host = await mountKit(
      <>
        <Switch label="A" disabled onChange={onChange} />
        <Switch label="B" readOnly onChange={onChange} />
      </>,
    );
    for (const el of host.querySelectorAll('input')) act(() => el.click());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('has no axe violations (label, aria-label only)', async () => {
    const host = await mountKit(
      <>
        <Switch label="Alerts" />
        <Switch aria-label="Dark mode" defaultChecked />
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('Switch styles', () => {
  it('has a --dq-hit-min row, a logical thumb offset (RTL) and forced-colors rules', () => {
    expect(css.shadow).toMatch(/\.dq-switch\s*\{[^}]*min-height:\s*var\(--dq-hit-min\)/);
    expect(css.shadow).toMatch(/margin-inline-start/);
    expect(css.shadow).not.toMatch(/translateX|\bleft\s*:/);
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
  });
});
