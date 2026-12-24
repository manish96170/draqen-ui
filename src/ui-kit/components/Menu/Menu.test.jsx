// @vitest-environment jsdom
import { act } from 'react';
import { Button } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';
import css from './Menu.css?dq';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { ContextMenu, Menu } from './index.jsx';

const onSelect = vi.fn();
const items = () => [
  { id: 'assign', label: 'Assign to me', icon: 'user', shortcut: 'I', onSelect },
  { id: 'copy', label: 'Copy link', onSelect },
  { separator: true },
  { id: 'archived', label: 'Archived', disabled: true },
  {
    id: 'more',
    label: 'More',
    items: [
      { id: 'sub1', label: 'Sub one', onSelect },
      { id: 'sub2', label: 'Sub two', onSelect },
    ],
  },
  { id: 'delete', label: 'Delete', danger: true, onSelect },
];
const q = (/** @type {string} */ s) => document.querySelector(s);
const active = () => document.activeElement?.textContent ?? '';

async function open(/** @type {Record<string, any>} */ props = {}) {
  onSelect.mockClear();
  const m = await mountOverlay(
    <Menu
      label="Actions"
      items={items()}
      trigger={<Button data-testid="t">Actions</Button>}
      {...props}
    />,
  );
  const trigger = /** @type {HTMLElement} */ (m.host.querySelector('[data-testid="t"]'));
  focus(trigger);
  press('ArrowDown', trigger);
  return { ...m, trigger };
}

describe('Menu', () => {
  it('opens on ArrowDown into the layer root, focusing the first item', async () => {
    const { layer, trigger } = await open();
    const menu = q('[role="menu"]');
    expect(layer.contains(menu)).toBe(true);
    expect(menu?.getAttribute('aria-label')).toBe('Actions');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(active()).toContain('Assign to me');
    expect(
      q('[role="menuitem"][aria-keyshortcuts]')?.getAttribute('aria-keyshortcuts'),
    ).toBeTruthy();
  });

  it('moves with arrows, Home and End, and skips nothing but keeps disabled focusable-aware', async () => {
    await open();
    press('ArrowDown');
    expect(active()).toContain('Copy link');
    press('End');
    expect(active()).toContain('Delete');
    press('Home');
    expect(active()).toContain('Assign to me');
    press('ArrowUp');
    expect(active()).toContain('Delete');
  });

  it('typeahead jumps to the matching item', async () => {
    await open();
    press('d');
    press('e');
    expect(active()).toContain('Delete');
  });

  it('Enter selects, runs onSelect, closes and returns focus to the trigger', async () => {
    const { trigger } = await open();
    press('ArrowDown');
    press('Enter');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(q('[role="menu"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('does not run a disabled item and Esc closes the menu', async () => {
    const { trigger } = await open();
    expect(q('[role="menuitem"][aria-disabled="true"]')?.textContent).toContain('Archived');
    press('Escape');
    expect(q('[role="menu"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('opens a submenu with ArrowRight, closes it with ArrowLeft, and Esc closes one level', async () => {
    await open();
    press('End');
    press('ArrowUp');
    expect(active()).toContain('More');
    expect(q('[aria-haspopup="menu"]')).not.toBeNull();
    press('ArrowRight');
    expect(document.querySelectorAll('[role="menu"]').length).toBe(2);
    expect(active()).toContain('Sub one');
    press('ArrowLeft');
    expect(document.querySelectorAll('[role="menu"]').length).toBe(1);
    press('ArrowRight');
    press('Escape');
    expect(document.querySelectorAll('[role="menu"]').length).toBe(1);
    press('Enter');
  });

  it('opens with a click and closes on an outside press', async () => {
    onSelect.mockClear();
    const { host } = await mountOverlay(
      <>
        <Button data-testid="out">Out</Button>
        <Menu label="Actions" items={items()} trigger={<Button data-testid="t">Actions</Button>} />
      </>,
    );
    click(/** @type {Element} */ (host.querySelector('[data-testid="t"]')));
    expect(q('[role="menu"]')).not.toBeNull();
    click(/** @type {Element} */ (host.querySelector('[data-testid="out"]')));
    expect(q('[role="menu"]')).toBeNull();
  });

  it('has hit-size rows, a focus outline separate from the fill, forced-colors rules, and no axe violations', async () => {
    await open();
    expect(css.shadow).toMatch(/min-height:max\(var\(--dq-row-h-sm\),var\(--dq-hit-min\)\)/);
    expect(css.shadow).toMatch(/\[data-focus-visible\]\s*\{[^}]*outline:/);
    expect(css.shadow).toMatch(/forced-colors/);
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe('ContextMenu', () => {
  it('opens on right-click and on Shift+F10, and Esc closes it', async () => {
    onSelect.mockClear();
    const { host } = await mountOverlay(
      <ContextMenu label="Row" items={items()}>
        <Button data-testid="row">Row</Button>
      </ContextMenu>,
    );
    const row = /** @type {HTMLElement} */ (host.querySelector('[data-testid="row"]'));
    act(() => {
      row.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: 10,
          clientY: 10,
        }),
      );
    });
    expect(q('[role="menu"]')).not.toBeNull();
    press('Escape');
    expect(q('[role="menu"]')).toBeNull();
    focus(row);
    press('F10', row, { shiftKey: true });
    expect(q('[role="menu"]')).not.toBeNull();
    press('ArrowDown');
    press('Enter');
    expect(onSelect).toHaveBeenCalled();
  });
});

describe('Menu checkbox items', () => {
  it('only checkable items are checkboxes and Enter toggles them', async () => {
    const toggle = vi.fn();
    const { host } = await mountOverlay(
      <Menu
        label="View"
        trigger={<Button data-testid="t">View</Button>}
        items={[
          { id: 'plain', label: 'Plain' },
          { id: 'closed', label: 'Show closed', checked: true, onSelect: toggle },
          { id: 'sub', label: 'Show sub-issues', checked: false, onSelect: toggle },
        ]}
      />,
    );
    const t = /** @type {HTMLElement} */ (host.querySelector('[data-testid="t"]'));
    focus(t);
    press('ArrowDown', t);
    const role = (/** @type {string} */ n) =>
      [...document.querySelectorAll('[role^="menuitem"]')].find((e) => e.textContent === n);
    expect(role('Plain')?.getAttribute('role')).toBe('menuitem');
    expect(role('Show closed')?.getAttribute('role')).toBe('menuitemcheckbox');
    expect(role('Show closed')?.getAttribute('aria-checked')).toBe('true');
    expect(role('Show sub-issues')?.getAttribute('aria-checked')).toBe('false');
    press('ArrowDown');
    press('Enter');
    expect(toggle).toHaveBeenCalledWith(false);
  });
});

describe('ContextMenu focus', () => {
  it('focuses the right-clicked target and returns focus to it on Esc', async () => {
    const { host } = await mountOverlay(
      <ContextMenu label="Row" items={items()}>
        <Button data-testid="row">Row</Button>
      </ContextMenu>,
    );
    const row = /** @type {HTMLElement} */ (host.querySelector('[data-testid="row"]'));
    act(() => {
      row.dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }),
      );
    });
    expect(q('[role="menu"]')).not.toBeNull();
    press('Escape');
    await settle();
    expect(document.activeElement).toBe(row);
  });
});
