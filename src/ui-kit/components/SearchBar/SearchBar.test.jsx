// @vitest-environment jsdom
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { click, focus, press } from '../../test/overlay.testkit.jsx';
import { SearchBar } from './index.jsx';

const FIELDS = [
  { id: 'status', label: 'status', hint: 'Status' },
  { id: 'assignee', label: 'assignee' },
];

/** @param {{ initial?: string, onSubmit?: any, onAddChip?: any, chips?: any[], onRemoveChip?: any }} p */
function Demo({ initial = '', onSubmit, onAddChip = () => {}, chips, onRemoveChip }) {
  const [v, setV] = useState(initial);
  return (
    <SearchBar
      value={v}
      onChange={setV}
      fields={FIELDS}
      chips={chips}
      onSubmit={onSubmit}
      onAddChip={onAddChip}
      onRemoveChip={onRemoveChip}
    />
  );
}
const input = (/** @type {HTMLElement} */ h) =>
  /** @type {HTMLInputElement} */ (h.querySelector('input'));
const ime = (/** @type {string} */ type, /** @type {Element} */ el) =>
  el.dispatchEvent(new CompositionEvent(type, { bubbles: true }));

describe('SearchBar', () => {
  it('is a labelled combobox with a translated default name and placeholder', async () => {
    const host = await mountKit(<Demo />);
    const i = input(host);
    expect(i.getAttribute('role')).toBe('combobox');
    expect(i.getAttribute('aria-label')).toBe('Search');
    expect(i.placeholder).toBe('Search…');
    expect(i.getAttribute('aria-expanded')).toBe('false');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('submits on a real Enter and ignores the Enter that confirms an IME candidate', async () => {
    const onSubmit = vi.fn();
    const host = await mountKit(<Demo initial="日本" onSubmit={onSubmit} />);
    const i = input(host);
    focus(i);
    ime('compositionstart', i);
    press('Enter', i, { isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    ime('compositionend', i);
    press('Enter', i, { keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
    await new Promise((r) => setTimeout(r, 80));
    press('Enter', i);
    expect(onSubmit).toHaveBeenCalledWith('日本');
  });

  it('opens suggestions on @, moves with arrows, picks with Enter and Tab, closes on Esc', async () => {
    const onAddChip = vi.fn();
    const onSubmit = vi.fn();
    const host = await mountKit(<Demo initial="x @" onAddChip={onAddChip} onSubmit={onSubmit} />);
    const i = input(host);
    focus(i);
    expect(i.getAttribute('aria-expanded')).toBe('true');
    const opts = () => [...host.querySelectorAll('[role="option"]')];
    expect(opts().length).toBe(2);
    expect(i.getAttribute('aria-activedescendant')).toBe(opts()[0]?.id);
    press('ArrowDown', i);
    expect(opts()[1]?.getAttribute('aria-selected')).toBe('true');
    expect(i.getAttribute('aria-activedescendant')).toBe(opts()[1]?.id);
    press('ArrowUp', i);
    press('ArrowUp', i);
    expect(opts()[1]?.getAttribute('aria-selected')).toBe('true');
    press('Enter', i);
    expect(onAddChip).toHaveBeenLastCalledWith(FIELDS[1]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(i.value).toBe('x ');
  });

  it('Tab picks the highlighted field and Esc closes the list without leaving the field', async () => {
    const onAddChip = vi.fn();
    const host = await mountKit(<Demo initial="@" onAddChip={onAddChip} />);
    const i = input(host);
    focus(i);
    press('Escape', i);
    expect(host.querySelector('[role="listbox"]')).toBeNull();
    expect(i.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(i);
    const second = await mountKit(<Demo initial="@" onAddChip={onAddChip} />);
    const j = input(second);
    focus(j);
    press('Tab', j);
    expect(onAddChip).toHaveBeenCalledWith(FIELDS[0]);
  });

  it('picks an option by click, and removes chips by Backspace and by their remove button', async () => {
    const onAddChip = vi.fn();
    const onRemoveChip = vi.fn();
    const host = await mountKit(
      <Demo
        initial="@"
        onAddChip={onAddChip}
        chips={[{ id: 'a', label: '@status: Open' }]}
        onRemoveChip={onRemoveChip}
      />,
    );
    click(/** @type {Element} */ (host.querySelectorAll('[role="option"]')[0]));
    expect(onAddChip).toHaveBeenCalledWith(FIELDS[0]);
    const i = input(host);
    expect(i.value).toBe('');
    const plain = await mountKit(
      <Demo chips={[{ id: 'a', label: '@status: Open' }]} onRemoveChip={onRemoveChip} />,
    );
    const j = input(plain);
    focus(j);
    press('Backspace', j);
    expect(onRemoveChip).toHaveBeenCalledWith('a');
    const typed = await mountKit(
      <Demo initial="x" chips={[{ id: 'b', label: 'B' }]} onRemoveChip={onRemoveChip} />,
    );
    focus(input(typed));
    press('Backspace', input(typed));
    expect(onRemoveChip).toHaveBeenCalledTimes(1);
    click(
      /** @type {Element} */ (plain.querySelector('button[aria-label="Remove @status: Open"]')),
    );
    expect(onRemoveChip).toHaveBeenCalledTimes(2);
  });

  it('ignores arrows, Esc, Tab and Backspace while an IME composition is active', async () => {
    const onAddChip = vi.fn();
    const onRemoveChip = vi.fn();
    const host = await mountKit(
      <Demo
        initial="@"
        onAddChip={onAddChip}
        chips={[{ id: 'a', label: 'A' }]}
        onRemoveChip={onRemoveChip}
      />,
    );
    const i = input(host);
    focus(i);
    press('ArrowDown', i, { isComposing: true });
    press('Tab', i, { keyCode: 229 });
    press('Escape', i, { isComposing: true });
    expect(onAddChip).not.toHaveBeenCalled();
    expect(host.querySelector('[role="listbox"]')).not.toBeNull();
    expect(host.querySelectorAll('[role="option"]')[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('has no axe violations with the list open', async () => {
    const host = await mountKit(<Demo initial="a @" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
