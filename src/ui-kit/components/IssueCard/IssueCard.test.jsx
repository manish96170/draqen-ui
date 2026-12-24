// @vitest-environment jsdom
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ReorderLiveRegion, useReorderKeyboard } from '@/platform/dnd/index.js';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press } from '../../test/overlay.testkit.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { IssueCard } from './index.jsx';

const mk = (/** @type {string} */ n) => ({
  id: n,
  key: `ENG-${n}`,
  title: `Task ${n}`,
  dueDate: '2026-03-12',
  labels: [{ id: 'l', name: 'Bug', color: '#E5484D' }],
});

function Column() {
  const [list, setList] = useState(['1', '2', '3']);
  const kit = useReorderKeyboard({
    ids: list,
    nameOf: (id) => `ENG-${id}`,
    onMove: (id, to, from) =>
      setList((l) => {
        const n = [...l];
        n.splice(from, 1);
        n.splice(to, 0, id);
        return n;
      }),
  });
  return (
    <>
      {list.map((id) => (
        <IssueCard
          key={id}
          issue={mk(id)}
          priority={<PriorityIcon level={1} />}
          reorder={kit.itemProps(id)}
        />
      ))}
      <ReorderLiveRegion message={kit.message} />
    </>
  );
}
const cards = () =>
  [...document.querySelectorAll('[data-issue-id]')].map((c) => c.getAttribute('data-issue-id'));

describe('IssueCard', () => {
  it('opens on Enter and click, names itself, shows due date and labels', async () => {
    const onOpen = vi.fn();
    const h = await mountOverlay(<IssueCard issue={mk('1')} onOpen={onOpen} />);
    const c = /** @type {HTMLElement} */ (h.host.querySelector('article'));
    expect(c.getAttribute('aria-label')).toBe('ENG-1 Task 1');
    expect(c.textContent).toContain('Mar 12');
    expect(c.textContent).toContain('Bug');
    focus(c);
    press('Enter');
    click(c);
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(await axeViolations(h.host)).toEqual([]);
  });

  it('keyboard drag through the reorder kit: Space lifts, arrow moves, Space drops, announced', async () => {
    await mountOverlay(<Column />);
    const first = () => /** @type {HTMLElement} */ (document.querySelector('[data-issue-id="1"]'));
    focus(first());
    press(' ');
    expect(first().hasAttribute('data-lifted')).toBe(true);
    press('ArrowDown');
    expect(cards()).toEqual(['2', '1', '3']);
    expect(document.activeElement).toBe(first());
    press(' ');
    expect(document.body.textContent).toContain('Dropped ENG-1 at position 2 of 3');
  });

  it('Alt+Arrow moves without lifting, Esc cancels a lift, and the selected card shows a tick', async () => {
    await mountOverlay(<Column />);
    const c = (/** @type {string} */ n) =>
      /** @type {HTMLElement} */ (document.querySelector(`[data-issue-id="${n}"]`));
    focus(c('2'));
    press('ArrowDown', c('2'), { altKey: true });
    expect(cards()).toEqual(['1', '3', '2']);
    press(' ', c('2'));
    press('ArrowUp', c('2'));
    press('Escape', c('2'));
    expect(cards()).toEqual(['1', '3', '2']);
    const s = await mountOverlay(<IssueCard issue={mk('9')} selected />);
    expect(s.host.querySelector('.dq-icard__tick')).not.toBeNull();
  });

  it('actions menu is the single-pointer alternative to dragging', async () => {
    const onSelect = vi.fn();
    const h = await mountOverlay(
      <IssueCard issue={mk('1')} actions={[{ id: 'mv', label: 'Move to Done', onSelect }]} />,
    );
    const b = /** @type {HTMLElement} */ (
      h.host.querySelector('button[aria-label="Actions for ENG-1"]')
    );
    click(b);
    click(/** @type {Element} */ (document.querySelector('[role="menuitem"]')));
    expect(onSelect).toHaveBeenCalled();
  });
});
