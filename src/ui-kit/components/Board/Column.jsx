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

/**
 * Keydown on a card. The lift belongs to the board (a lifted card changes column, so it cannot live in one
 * column's reorder kit): Space lifts, Up/Down change the position, Left/Right (mirrored in RTL) the column,
 * Home/End first and last, Space or Enter drops, Escape restores the original place. `[` and `]` move columns at
 * any time. Alt+Arrow is left to the reorder kit.
 * @param {ReturnType<typeof useReorderKeyboard>} kit
 * @param {{ id: string, step: (id: string, colId: string, d: number) => void, go: Function,
 *   lift: ReturnType<typeof import('./lift.js').useBoardLift>, total: number, index: (id: string) => number }} o
 */
function useCardKeys(kit, { id: colId, step, go, lift, total, index }) {
  return (/** @type {string} */ id) =>
    (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !composing(e);
      if (e.target !== e.currentTarget || !plain)
        return /** @type {any} */ (kit.itemProps(id)).onKeyDown?.(e);
      const lifted = lift.liftedId === id;
      const d = columnStep(e.key, lifted, isRtl(e.currentTarget));
      const to = lifted ? verticalTarget(e.key, index(id), total) : null;
      const act = d
        ? () => step(id, colId, d)
        : to !== null
          ? () => go(id, colId, to)
          : lifeKey(e.key, lifted, lift, id);
      if (!act) return /** @type {any} */ (kit.itemProps(id)).onKeyDown?.(e);
      e.preventDefault();
      e.stopPropagation();
      act();
    };
}

/** Target position of Up/Down/Home/End while lifted, else null. @param {string} key @param {number} at @param {number} total */
function verticalTarget(key, at, total) {
  if (key === 'ArrowUp') return Math.max(0, at - 1);
  if (key === 'ArrowDown') return Math.min(total - 1, at + 1);
  if (key === 'Home') return 0;
  return key === 'End' ? total - 1 : null;
}

/** The lift action of Space, Enter or Escape, or undefined. @param {string} key @param {boolean} lifted @param {ReturnType<typeof import('./lift.js').useBoardLift>} lift @param {string} id */
function lifeKey(key, lifted, lift, id) {
  if (!lifted) return key === ' ' ? () => lift.pick(id) : undefined;
  if (key === ' ' || key === 'Enter') return () => lift.drop(id);
  return key === 'Escape' ? () => lift.cancel(id) : undefined;
}

/** One card of a column with its drag, lift and menu props. @param {any} p */
function CardItem({ it, i, kit, keysOf, over, rest, api, cols, col, t, total }) {
  return (
    <li
      className="dq-board__card"
      data-card-id={it.id}
      data-drop={over && rest[over.index]?.id === it.id ? 'before' : undefined}
      data-dragging={api.drag?.id === it.id ? '' : undefined}
    >
      {api.renderCard(it, {
        reorder: {
          ...kit.itemProps(it.id),
          'data-lifted': api.lift.liftedId === it.id ? '' : undefined,
          onKeyDown: keysOf(it.id),
        },
        pointerProps: api.pointerProps(it.id),
        dragging: api.drag?.id === it.id,
        actions: cardActions({ t, cols, id: it.id, colId: col.id, index: i, total, go: api.go }),
      })}
    </li>
  );
}

/**
 * One column: header, cards and its own reorder kit (Space lifts, Up and Down move, Space or Enter drops, Esc
 * cancels, Alt+Arrow moves directly), plus the board's column moves: `[` and `]` any time, Left and Right while
 * lifted (mirrored in RTL); a column move drops the card in the new column.
 * @param {{ col: { id: string, title: string, items: any[] }, shown: any[], cols: { id: string, title: string }[],
 *   api: { renderCard: (item: any, p: any) => import('react').ReactNode, nameOf: (i: any) => string,
 *   go: (id: string, columnId: string, at: number, quiet?: boolean) => void, pointerProps: (id: string) => any,
 *   lift: ReturnType<typeof import('./lift.js').useBoardLift>,
 *   drag: { id: string, over: { columnId: string, index: number } | null } | null, onMore: (id: string) => void },
 *   step: (id: string, colId: string, d: number) => void }} p
 */
export function Column({ col, shown, cols, api, step }) {
  const t = useT();
  const fmt = useFormat();
  const byId = new Map(shown.map((i) => [i.id, i]));
  const ids = shown.map((i) => i.id);
  const kit = useReorderKeyboard({
    ids,
    nameOf: (id) => api.nameOf(byId.get(id)),
    onMove: (id, to) => api.go(id, col.id, to, true),
  });
  const keysOf = useCardKeys(kit, {
    id: col.id,
    step,
    go: api.go,
    lift: api.lift,
    total: shown.length,
    index: (id) => ids.indexOf(id),
  });
  const over = api.drag?.over?.columnId === col.id ? api.drag.over : null;
  const rest = shown.filter((i) => i.id !== api.drag?.id);
  const card = (/** @type {any} */ it, /** @type {number} */ i) => (
    <CardItem
      key={it.id}
      {...{ it, i, kit, keysOf, over, rest, api, cols, col, t, total: shown.length }}
    />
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
      <ul className="dq-board__cards" aria-label={col.title} tabIndex={-1}>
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
