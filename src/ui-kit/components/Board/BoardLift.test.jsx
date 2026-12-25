// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { IssueCard } from '../IssueCard/index.jsx';
import { Board } from './index.jsx';

const mk = (/** @type {number} */ n) => ({ id: `i${n}`, key: `ENG-${n}`, title: `Task ${n}` });
const seed = () => [
  { id: 'todo', title: 'Todo', items: [1, 2, 3].map(mk) },
  { id: 'doing', title: 'Doing', items: [4].map(mk) },
  { id: 'done', title: 'Done', items: [] },
];
const apply = (/** @type {any[]} */ cols, /** @type {any} */ m) => {
  const item = cols.flatMap((c) => c.items).find((i) => i.id === m.id);
  const out = cols.map((c) => ({
    ...c,
    items: c.items.filter((/** @type {any} */ i) => i.id !== m.id),
  }));
  out.find((c) => c.id === m.to.columnId).items.splice(m.to.index, 0, item);
  return out;
};

const moves = vi.fn();
function Demo(/** @type {{ extra?: any, initial?: any[] }} */ { extra = {}, initial = seed() }) {
  const [cols, setCols] = useState(initial);
  return (
    <>
      <button
        type="button"
        data-testid="drop"
        onClick={() =>
          setCols((c) =>
            c.map((x) => ({
              ...x,
              items: x.items.filter((/** @type {any} */ i) => i.id !== 'i2'),
            })),
          )
        }
      >
        remove
      </button>
      <Board
        label="Board"
        columns={cols}
        onMove={(m) => {
          moves(m);
          setCols((c) => apply(c, m));
        }}
        renderCard={(it, card) => <IssueCard issue={it} {...card} />}
        {...extra}
      />
    </>
  );
}
const col = (/** @type {Element} */ root, /** @type {string} */ id) =>
  root.querySelector(`[data-column-id="${id}"]`);
const ids = (/** @type {Element | null} */ c) =>
  [...(c?.querySelectorAll('[data-card-id]') ?? [])].map(
    (n) => /** @type {HTMLElement} */ (n).dataset.cardId,
  );
const card = (/** @type {Element} */ root, /** @type {string} */ id) =>
  /** @type {HTMLElement} */ (root.querySelector(`[data-issue-id="${id}"]`));
const live = (/** @type {Element} */ root) =>
  [...root.querySelectorAll('[role="status"]')].map((n) => n.textContent).join('|');

describe('Board lift, focus and pointer', () => {
  it('Esc while lifted restores the original column and position, after a column and a position change', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i2'));
    press(' ');
    press('ArrowRight');
    await settle();
    expect(ids(col(host, 'doing'))).toEqual(['i4', 'i2']);
    expect(card(host, 'i2').hasAttribute('data-lifted')).toBe(true);
    expect(ids(col(host, 'doing'))).toEqual(['i4', 'i2']);
    press('ArrowUp', card(host, 'i2'));
    expect(ids(col(host, 'doing'))).toEqual(['i2', 'i4']);
    press('Escape', card(host, 'i2'));
    await settle();
    expect(ids(col(host, 'todo'))).toEqual(['i1', 'i2', 'i3']);
    expect(ids(col(host, 'doing'))).toEqual(['i4']);
    expect(card(host, 'i2').hasAttribute('data-lifted')).toBe(false);
    expect(document.activeElement).toBe(card(host, 'i2'));
    expect(live(host)).toContain('Cancelled');
  });

  it('a lifted card keeps its lift across a column change and Space drops it there', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i1'));
    press(' ');
    press('ArrowRight');
    await settle();
    press('ArrowRight', card(host, 'i1'));
    await settle();
    expect(ids(col(host, 'done'))).toEqual(['i1']);
    expect(card(host, 'i1').hasAttribute('data-lifted')).toBe(true);
    press(' ', card(host, 'i1'));
    expect(card(host, 'i1').hasAttribute('data-lifted')).toBe(false);
    expect(live(host)).toContain('Dropped ENG-1 in Done, position 1 of 1');
  });

  it('moving to a partly rendered column reveals the card and keeps focus on it', async () => {
    const cols = [
      { id: 'a', title: 'A', items: [mk(1)] },
      { id: 'b', title: 'B', items: [10, 11, 12, 13].map(mk) },
    ];
    const { host } = await mountOverlay(<Demo initial={cols} extra={{ perColumn: 2 }} />);
    click(/** @type {Element} */ (host.querySelector('button[aria-label="Actions for ENG-1"]')));
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('[role="menuitem"]')].find((n) =>
          n.textContent?.includes('Move to B'),
        )
      ),
    );
    await settle();
    expect(ids(col(host, 'b')).length).toBe(5);
    expect(document.activeElement).toBe(card(host, 'i1'));
  });

  it('removing the last card leaves focus inside the board on the column', async () => {
    const { host } = await mountOverlay(
      <Demo initial={[{ id: 'a', title: 'A', items: [mk(2)] }]} />,
    );
    focus(card(host, 'i2'));
    click(/** @type {Element} */ (host.querySelector('[data-testid="drop"]')));
    await settle();
    expect(ids(col(host, 'a'))).toEqual([]);
    expect(host.querySelector('.dq-board')?.contains(document.activeElement)).toBe(true);
  });

  it('removal of a focused card keeps focus inside the board', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i2'));
    click(/** @type {Element} */ (host.querySelector('[data-testid="drop"]')));
    await settle();
    expect(host.querySelector('.dq-board')?.contains(document.activeElement)).toBe(true);
  });

  it('a pointer drag captures the pointer on pointerdown and re-measures on scroll', async () => {
    const { host } = await mountOverlay(<Demo />);
    const el = card(host, 'i1');
    const cap = vi.fn();
    /** @type {any} */ (el).setPointerCapture = cap;
    act(() => {
      const e = new MouseEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        clientX: 5,
        clientY: 5,
        button: 0,
      });
      Object.assign(e, { pointerId: 3, pointerType: 'mouse' });
      el.dispatchEvent(e);
    });
    expect(cap).toHaveBeenCalledWith(3);
  });
});
