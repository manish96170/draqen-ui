import { ReorderLiveRegion, useReorderKeyboard } from '@/platform/dnd/index.js';
import { useFormat, useT } from '@/platform/i18n/react.js';
import { Button } from '../Button/index.jsx';
import { columnStep, isRtl } from './model.js';

/** @param {import('react').KeyboardEvent<HTMLElement>} e */
const composing = (e) => e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229;

/**
 * Menu entries of one card: every route a gesture has (move to a column, move within the column), so a
 * single-pointer user needs no drag (WCAG 2.5.7).
 * @param {{ t: ReturnType<typeof useT>, cols: { id: string, title: string }[], id: string, colId: string,
 *   index: number, total: number, go: (id: string, columnId: string, at: number) => void }} o
 */
export function cardActions({ t, cols, id, colId, index, total, go }) {
  const at = (/** @type {number} */ i) => () => go(id, colId, i);
  return [
    ...cols
      .filter((c) => c.id !== colId)
      .map((c) => ({
        id: `col-${c.id}`,
        label: t('common.board.move_to.label', { column: c.title }),
        onSelect: () => go(id, c.id, Number.POSITIVE_INFINITY),
      })),
    { separator: true },
    { id: 'top', label: t('common.board.move_top.label'), disabled: index === 0, onSelect: at(0) },
    {
      id: 'up',
      label: t('common.board.move_up.label'),
      disabled: index === 0,
      onSelect: at(index - 1),
    },
    {
      id: 'down',
      label: t('common.board.move_down.label'),
      disabled: index >= total - 1,
      onSelect: at(index + 1),
    },
    {
      id: 'bottom',
      label: t('common.board.move_bottom.label'),
      disabled: index >= total - 1,
      onSelect: at(total - 1),
    },
  ];
}

/** Keydown on a card: board column moves first, then the reorder kit's own keys. Returns the handler factory.
 * @param {ReturnType<typeof useReorderKeyboard>} kit @param {string} colId @param {(id: string, colId: string, d: number) => void} step */
function useCardKeys(kit, colId, step) {
  return (/** @type {string} */ id) =>
    (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
      if (e.target === e.currentTarget && !composing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const rtl = isRtl(e.currentTarget);
        const d = columnStep(e.key, kit.liftedId === id, rtl);
        if (d) {
          e.preventDefault();
          e.stopPropagation();
          return step(id, colId, d);
        }
      }
      /** @type {any} */ (kit.itemProps(id)).onKeyDown(e);
    };
}

/**
 * One column: header, cards and its own reorder kit (Space lifts, Up and Down move, Space or Enter drops, Esc
 * cancels, Alt+Arrow moves directly), plus the board's column moves: `[` and `]` any time, Left and Right while
 * lifted (mirrored in RTL); a column move drops the card in the new column.
 * @param {{ col: { id: string, title: string, items: any[] }, shown: any[], cols: { id: string, title: string }[],
 *   api: { renderCard: (item: any, p: any) => import('react').ReactNode, nameOf: (i: any) => string,
 *   go: (id: string, columnId: string, at: number, quiet?: boolean) => void, pointerProps: (id: string) => any,
 *   drag: { id: string, over: { columnId: string, index: number } | null } | null, onMore: (id: string) => void },
 *   step: (id: string, colId: string, d: number) => void }} p
 */
export function Column({ col, shown, cols, api, step }) {
  const t = useT();
  const fmt = useFormat();
  const byId = new Map(shown.map((i) => [i.id, i]));
  const kit = useReorderKeyboard({
    ids: shown.map((i) => i.id),
    nameOf: (id) => api.nameOf(byId.get(id)),
    onMove: (id, to) => api.go(id, col.id, to, true),
  });
  const keysOf = useCardKeys(kit, col.id, step);
  const over = api.drag?.over?.columnId === col.id ? api.drag.over : null;
  const rest = shown.filter((i) => i.id !== api.drag?.id);
  const card = (/** @type {any} */ it, /** @type {number} */ i) => (
    <li
      key={it.id}
      className="dq-board__card"
      data-card-id={it.id}
      data-drop={over && rest[over.index]?.id === it.id ? 'before' : undefined}
      data-dragging={api.drag?.id === it.id ? '' : undefined}
    >
      {api.renderCard(it, {
        reorder: { ...kit.itemProps(it.id), onKeyDown: keysOf(it.id) },
        pointerProps: api.pointerProps(it.id),
        dragging: api.drag?.id === it.id,
        actions: cardActions({
          t,
          cols,
          id: it.id,
          colId: col.id,
          index: i,
          total: shown.length,
          go: api.go,
        }),
      })}
    </li>
  );
  return (
    <section
      className="dq-board__col"
      data-column-id={col.id}
      data-over={over ? '' : undefined}
      aria-label={t('common.board.column.label', { title: col.title, count: col.items.length })}
    >
      <h3 className="dq-board__head">
        <span>{col.title}</span>
        <span className="dq-board__count">{fmt.number(col.items.length)}</span>
      </h3>
      <ul className="dq-board__cards" aria-label={col.title}>
        {shown.map(card)}
        {over && over.index >= rest.length && <li className="dq-board__end" aria-hidden="true" />}
      </ul>
      {col.items.length === 0 && <p className="dq-board__empty">{t('common.board.empty.label')}</p>}
      {col.items.length > shown.length && (
        <Button variant="ghost" size="sm" onPress={() => api.onMore(col.id)}>
          {t('common.board.more.label', { count: col.items.length - shown.length })}
        </Button>
      )}
      <ReorderLiveRegion message={kit.message} />
    </section>
  );
}
