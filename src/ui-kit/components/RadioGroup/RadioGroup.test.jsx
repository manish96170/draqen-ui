// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './RadioGroup.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { RadioGroup } from './index.jsx';

const options = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma', disabled: true },
];

describe('RadioGroup', () => {
  it('is a named radiogroup with one radio per option', async () => {
    const host = await mountKit(<RadioGroup label="Plan" options={options} defaultValue="a" />);
    const group = /** @type {HTMLElement} */ (host.querySelector('[role="radiogroup"]'));
    expect(group.getAttribute('aria-labelledby')).toBeTruthy();
    expect(host.querySelectorAll('input[type="radio"]').length).toBe(3);
    expect(/** @type {HTMLInputElement} */ (host.querySelector('input[value="a"]')).checked).toBe(
      true,
    );
  });

  it('reports the chosen id and skips disabled options', async () => {
    const onChange = vi.fn();
    const host = await mountKit(<RadioGroup label="Plan" options={options} onChange={onChange} />);
    act(() => /** @type {HTMLElement} */ (host.querySelector('input[value="b"]')).click());
    expect(onChange).toHaveBeenCalledWith('b');
    act(() => /** @type {HTMLElement} */ (host.querySelector('input[value="c"]')).click());
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('can be named with aria-label and disabled as a whole', async () => {
    const onChange = vi.fn();
    const host = await mountKit(
      <RadioGroup aria-label="Plan" options={options} disabled onChange={onChange} />,
    );
    act(() => /** @type {HTMLElement} */ (host.querySelector('input[value="a"]')).click());
    expect(onChange).not.toHaveBeenCalled();
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Plan');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <>
        <RadioGroup label="Plan" options={options} defaultValue="b" />
        <RadioGroup aria-label="Size" orientation="horizontal" options={options} invalid />
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('RadioGroup styles', () => {
  it('has a --dq-hit-min row and forced-colors rules', () => {
    expect(css.shadow).toMatch(/\.dq-radio\s*\{[^}]*min-height:\s*var\(--dq-hit-min\)/);
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
  });
});
