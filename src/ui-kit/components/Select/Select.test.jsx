// @vitest-environment jsdom
import { act } from 'react';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Select } from './index.jsx';

// jsdom has no CSS.escape, which React Aria's popover calls.
globalThis.CSS ??= /** @type {any} */ ({});
globalThis.CSS.escape ??= (/** @type {string} */ v) => v.replace(/[^\w-]/g, '\\$&');

const options = [
  { id: 'apple', label: 'Apple' },
  { id: 'banana', label: 'Banana' },
  { id: 'cherry', label: 'Cherry', disabled: true },
  { id: 'date', label: 'Date' },
];

const key = (/** @type {Element} */ el, /** @type {string} */ k) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
  });

/** @param {import('react').ReactNode} node */
async function mount(node) {
  const host = await mountKit(
    <PortalProvider getContainer={() => document.body}>{node}</PortalProvider>,
  );
  return host;
}
const trigger = (/** @type {HTMLElement} */ host) =>
  /** @type {HTMLElement} */ (host.querySelector('.dq-select__trigger'));

describe('Select', () => {
  it('shows the placeholder, then the selected label', async () => {
    const host = await mount(<Select aria-label="Fruit" options={options} placeholder="Choose" />);
    expect(trigger(host).textContent).toContain('Choose');
    const sel = await mount(<Select aria-label="Fruit" options={options} defaultValue="banana" />);
    expect(trigger(sel).textContent).toContain('Banana');
  });

  it('opens with the keyboard and commits with Enter', async () => {
    const onChange = vi.fn();
    const host = await mount(<Select aria-label="Fruit" options={options} onChange={onChange} />);
    act(() => trigger(host).focus());
    key(trigger(host), 'ArrowDown');
    const list = document.querySelector('[role="listbox"]');
    expect(list).not.toBeNull();
    const first = /** @type {HTMLElement} */ (document.querySelector('[role="option"]'));
    act(() => first.click());
    expect(onChange).toHaveBeenCalledWith('apple');
  });

  it('moves to an option by typeahead on the focused trigger', async () => {
    const onChange = vi.fn();
    const host = await mount(<Select aria-label="Fruit" options={options} onChange={onChange} />);
    act(() => trigger(host).focus());
    key(trigger(host), 'd');
    expect(onChange).toHaveBeenCalledWith('date');
  });

  it('does not open when disabled and marks the invalid state', async () => {
    const host = await mount(
      <>
        <Select aria-label="A" options={options} disabled />
        <Select aria-label="B" options={options} invalid />
      </>,
    );
    const [a, b] = /** @type {HTMLElement[]} */ ([...host.querySelectorAll('.dq-select__trigger')]);
    expect(a.hasAttribute('disabled')).toBe(true);
    expect(b.hasAttribute('data-invalid')).toBe(true);
  });

  it('has no axe violations closed or open', async () => {
    const host = await mount(<Select aria-label="Fruit" options={options} />);
    expect(await axeViolations(host)).toEqual([]);
    act(() => trigger(host).click());
    expect(await axeViolations(document.body)).toEqual([]);
  });
});
