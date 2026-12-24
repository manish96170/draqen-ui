// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { focus, press } from '../../test/overlay.testkit.jsx';
import { TreeView } from './index.jsx';
import { childrenOf, flatten, indexOf, isWithin } from './tree-model.js';

/** @type {any[]} */
const base = [
  { id: 'a', title: 'Handbook' },
  { id: 'b', title: 'Release', parentId: 'a' },
  { id: 'c', title: 'On-call', parentId: 'a' },
  { id: 'd', title: 'Design' },
];
const onMove = vi.fn();
function Demo(/** @type {any} */ p) {
  const [nodes, setNodes] = useState(base);
  const [sel, setSel] = useState('b');
  return (
    <TreeView
      label="Docs"
      nodes={nodes}
      selectedId={sel}
      onSelect={setSel}
      onMove={(id, parent) => {
        onMove(id, parent);
        setNodes((l) => l.map((n) => (n.id === id ? { ...n, parentId: parent } : n)));
      }}
      {...p}
    />
  );
}
const item = (/** @type {HTMLElement} */ h, /** @type {string} */ id) =>
  /** @type {HTMLElement} */ (h.querySelector(`[data-node="${id}"]`));
const tick = () => act(() => new Promise((r) => setTimeout(r, 20)));

describe('TreeView', () => {
  it('has tree semantics: level, set, expanded, selected, one tab stop', async () => {
    const host = await mountKit(<Demo />);
    expect(host.querySelector('[role="tree"]')).not.toBeNull();
    const a = item(host, 'a');
    expect(a.getAttribute('aria-expanded')).toBe('true');
    expect(a.getAttribute('aria-level')).toBe('1');
    expect(item(host, 'c').getAttribute('aria-level')).toBe('2');
    expect(item(host, 'c').getAttribute('aria-posinset')).toBe('2');
    expect(item(host, 'c').getAttribute('aria-setsize')).toBe('2');
    expect(item(host, 'b').getAttribute('aria-selected')).toBe('true');
    expect(host.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1);
  });

  it('navigates and expands with real keys', async () => {
    const host = await mountKit(<Demo />);
    focus(item(host, 'b'));
    press('ArrowLeft');
    expect(document.activeElement).toBe(item(host, 'a'));
    press('ArrowLeft');
    expect(item(host, 'b')).toBeNull();
    expect(item(host, 'a').getAttribute('aria-expanded')).toBe('false');
    press('ArrowRight');
    expect(item(host, 'b')).not.toBeNull();
    press('ArrowRight');
    expect(document.activeElement).toBe(item(host, 'b'));
    press('End');
    expect(document.activeElement).toBe(item(host, 'd'));
    press('Enter');
    expect(item(host, 'd').getAttribute('aria-selected')).toBe('true');
  });

  it('indents with Alt+Right and outdents with Alt+Left, announcing and keeping focus', async () => {
    const host = await mountKit(<Demo />);
    focus(item(host, 'd'));
    press('ArrowRight', undefined, { altKey: true });
    await tick();
    expect(onMove).toHaveBeenLastCalledWith('d', 'a');
    expect(item(host, 'd').getAttribute('aria-level')).toBe('2');
    expect(document.activeElement).toBe(item(host, 'd'));
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Moved Design');
    press('ArrowLeft', undefined, { altKey: true });
    await tick();
    expect(onMove).toHaveBeenLastCalledWith('d', null);
    expect(document.activeElement).toBe(item(host, 'd'));
  });

  it('offers Indent and Outdent buttons as a single-pointer alternative to drag', async () => {
    onMove.mockClear();
    const host = await mountKit(<Demo />);
    const btn = (/** @type {string} */ l) =>
      /** @type {HTMLElement} */ (host.querySelector(`button[aria-label="${l}"]`));
    expect(btn('Indent Handbook').hasAttribute('disabled')).toBe(true);
    expect(btn('Outdent Release').hasAttribute('disabled')).toBe(false);
    expect(btn('Indent Release').hasAttribute('disabled')).toBe(true);
    act(() => btn('Indent Design').click());
    expect(onMove).toHaveBeenLastCalledWith('d', 'a');
    await tick();
    act(() => btn('Outdent Design').click());
    expect(onMove).toHaveBeenLastCalledWith('d', null);
  });

  it('has no move buttons in readOnly', async () => {
    const host = await mountKit(<Demo readOnly />);
    expect(host.querySelector('button[aria-label^="Indent"]')).toBeNull();
  });

  it('does not move in readOnly', async () => {
    onMove.mockClear();
    const host = await mountKit(<Demo readOnly />);
    focus(item(host, 'd'));
    press('ArrowRight', undefined, { altKey: true });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('nests by pointer drag onto a row', async () => {
    onMove.mockClear();
    const host = await mountKit(<Demo />);
    const rect = (/** @type {number} */ top) => ({
      top,
      bottom: top + 10,
      left: 0,
      right: 100,
      width: 100,
      height: 10,
    });
    for (const [i, n] of host.querySelectorAll('[data-node]').entries())
      n.getBoundingClientRect = () => /** @type {any} */ (rect(i * 10));
    const d = item(host, 'd');
    const ev = (/** @type {string} */ t, /** @type {number} */ y) =>
      act(() => {
        d.dispatchEvent(
          Object.assign(new MouseEvent(t, { bubbles: true, clientX: 5, clientY: y }), {
            pointerId: 1,
          }),
        );
      });
    ev('pointerdown', 35);
    ev('pointermove', 45);
    ev('pointermove', 15);
    ev('pointerup', 15);
    await tick();
    expect(onMove).toHaveBeenCalledWith('d', 'b');
  });

  it('has no axe violations and a translated twist label', async () => {
    const host = await mountKit(<Demo />);
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Collapse Handbook');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('indexes the nodes once per array, so lookups do not rescan', () => {
    const big = Array.from({ length: 20000 }, (_, i) => ({
      id: `n${i}`,
      title: `N${i}`,
      parentId: i % 10 === 0 ? null : `n${i - (i % 10)}`,
    }));
    expect(indexOf(big)).toBe(indexOf(big));
    expect(childrenOf(big, 'n0')).toHaveLength(9);
    expect(isWithin(big, 'n7', 'n0')).toBe(true);
    const rows = flatten(big, new Set(big.map((n) => n.id)));
    expect(rows).toHaveLength(20000);
    expect(rows[1].level).toBe(2);
  });

  it('shows the empty text', async () => {
    expect((await mountKit(<TreeView label="x" nodes={[]} />)).textContent).toBe('Nothing to show');
  });
});
