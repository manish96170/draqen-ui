// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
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

describe('Board', () => {
  it('names columns, counts cards, has no axe violations', async () => {
    const h = await mountOverlay(<Demo />);
    const sections = [...h.host.querySelectorAll('section')];
    expect(sections[0].getAttribute('aria-label')).toMatch(/^Todo, 3 issue/);
    expect(h.host.textContent).toContain('No issue');
    expect(await axeViolations(h.host)).toEqual([]);
  });

  it('keyboard: lift, change position, drop; focus stays and it is announced once', async () => {
    moves.mockClear();
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i1'));
    press(' ');
    press('ArrowDown');
    expect(ids(col(host, 'todo'))).toEqual(['i2', 'i1', 'i3']);
    expect(document.activeElement).toBe(card(host, 'i1'));
    press(' ');
    expect(live(host)).toContain('Dropped ENG-1 in Todo, position 2 of 3');
    expect(moves).toHaveBeenCalledTimes(1);
    expect(moves.mock.calls[0][0]).toEqual({
      id: 'i1',
      from: { columnId: 'todo', index: 0 },
      to: { columnId: 'todo', index: 1 },
    });
  });

  it('keyboard: ArrowRight while lifted and ] move the card to the next column, with focus and announcement', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i1'));
    press(' ');
    press('ArrowRight');
    expect(ids(col(host, 'doing'))).toEqual(['i1', 'i4']);
    await settle();
    expect(document.activeElement).toBe(card(host, 'i1'));
    expect(live(host)).toContain('Moved ENG-1 to Doing, position 1 of 2');
    press(']', card(host, 'i1'));
    expect(ids(col(host, 'done'))).toEqual(['i1']);
    expect(live(host)).toContain('Moved ENG-1 to Done, position 1 of 1');
    press('[', card(host, 'i1'));
    expect(ids(col(host, 'doing'))).toEqual(['i1', 'i4']);
    expect(document.activeElement).toBe(card(host, 'i1'));
  });

  it('RTL swaps ArrowLeft and ArrowRight', async () => {
    const { host } = await mountOverlay(
      <div dir="rtl" style={{ direction: 'rtl' }}>
        <Demo />
      </div>,
    );
    focus(card(host, 'i1'));
    press(' ');
    press('ArrowLeft');
    expect(ids(col(host, 'doing'))).toContain('i1');
  });

  it('does nothing at the last column and does not treat an IME composition key as a move', async () => {
    moves.mockClear();
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i4'));
    press(']', card(host, 'i4'), { isComposing: true });
    press('[', card(host, 'i4'), { keyCode: 229 });
    expect(moves).not.toHaveBeenCalled();
    press(']', card(host, 'i4'));
    await settle();
    press(']', card(host, 'i4'));
    expect(moves).toHaveBeenCalledTimes(1);
  });

  it('the actions menu moves to a column and within the column (no drag needed)', async () => {
    moves.mockClear();
    const { host } = await mountOverlay(<Demo />);
    const open = (/** @type {string} */ key) =>
      click(/** @type {Element} */ (host.querySelector(`button[aria-label="Actions for ${key}"]`)));
    const choose = (/** @type {string} */ name) =>
      click(
        /** @type {Element} */ (
          [...document.querySelectorAll('[role="menuitem"]')].find((n) =>
            n.textContent?.includes(name),
          )
        ),
      );
    open('ENG-1');
    const items = [...document.querySelectorAll('[role="menuitem"]')].map((n) => n.textContent);
    expect(items).toEqual(
      expect.arrayContaining(['Move to Doing', 'Move to Done', 'Move down', 'Move to bottom']),
    );
    expect(
      document.querySelector('[role="menuitem"][aria-disabled="true"]')?.textContent,
    ).toContain('Move to top');
    choose('Move down');
    expect(ids(col(host, 'todo'))).toEqual(['i2', 'i1', 'i3']);
    expect(live(host)).toContain('Moved ENG-1 to Todo, position 2 of 3');
    await settle();
    open('ENG-3');
    choose('Move to Done');
    expect(ids(col(host, 'done'))).toEqual(['i3']);
    expect(live(host)).toContain('Moved ENG-3 to Done, position 1 of 1');
    await settle();
    expect(document.activeElement).toBe(card(host, 'i3'));
  });

  it('pointer drag moves between columns and within one; Esc cancels', async () => {
    moves.mockClear();
    const { host } = await mountOverlay(<Demo />);
    const rect = (/** @type {Element} */ el, /** @type {number[]} */ [left, top, w, h]) =>
      /** @type {any} */ (
        (el.getBoundingClientRect = () => ({
          toJSON: () => ({}),
          left,
          right: left + w,
          top,
          bottom: top + h,
          width: w,
          height: h,
          x: left,
          y: top,
        }))
      );
    ['todo', 'doing', 'done'].forEach((c, i) =>
      rect(/** @type {Element} */ (col(host, c)), [i * 120, 0, 100, 200]),
    );
    for (const c of ['todo', 'doing'])
      ids(col(host, c)).forEach((id, i) =>
        rect(/** @type {Element} */ (col(host, c)?.querySelector(`[data-card-id="${id}"]`)), [
          c === 'todo' ? 0 : 120,
          i * 50,
          100,
          40,
        ]),
      );
    const el = card(host, 'i1');
    const fire = (/** @type {string} */ type, /** @type {number} */ x, /** @type {number} */ y) =>
      act(() => {
        const e = new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: y,
          button: 0,
        });
        Object.assign(e, { pointerId: 1, pointerType: 'mouse' });
        el.dispatchEvent(e);
      });
    fire('pointerdown', 10, 10);
    fire('pointermove', 12, 10);
    expect(host.querySelector('[data-dragging]')).toBeNull();
    fire('pointermove', 130, 10);
    expect(host.querySelector('[data-dragging]')).not.toBeNull();
    fire('pointerup', 130, 10);
    expect(ids(col(host, 'doing'))).toEqual(['i1', 'i4']);
    expect(live(host)).toContain('Dropped ENG-1 in Doing, position 1 of 2');
    expect(moves).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-dragging]')).toBeNull();
  });

  it('moves focus to the neighbour when the focused card disappears', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(card(host, 'i2'));
    click(/** @type {Element} */ (host.querySelector('[data-testid="drop"]')));
    await settle();
    expect(ids(col(host, 'todo'))).toEqual(['i1', 'i3']);
    const active = document.activeElement;
    expect(
      active === host.querySelector('[data-testid="drop"]') || active === card(host, 'i3'),
    ).toBe(true);
  });

  it('shows N more past perColumn and keeps working inside a shadow root', async () => {
    const many = [{ id: 'a', title: 'A', items: Array.from({ length: 5 }, (_, i) => mk(i + 10)) }];
    const shadow = await mountShadow(<Demo initial={many} extra={{ perColumn: 2 }} />);
    expect(shadow.querySelectorAll('[data-card-id]').length).toBe(2);
    const more = /** @type {HTMLElement} */ (
      [...shadow.querySelectorAll('button')].find((b) => b.textContent?.includes('3 more'))
    );
    click(more);
    expect(shadow.querySelectorAll('[data-card-id]').length).toBe(4);
    const c = /** @type {HTMLElement} */ (shadow.querySelector('[data-issue-id="i10"]'));
    c.focus();
    press(' ', c);
    press('ArrowDown', c);
    expect(shadow.querySelector('[data-card-id]')?.getAttribute('data-card-id')).toBe('i11');
  });
});
