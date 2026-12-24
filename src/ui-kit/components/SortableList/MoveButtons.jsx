import { IconButton } from '../IconButton/index.jsx';

/**
 * Move up / Move down buttons of a row: the same path as the keyboard (the reorder kit's `handleProps`), so the
 * move is announced and the row keeps focus. They are the touch and switch-control route to reordering.
 * @param {{ kit: ReturnType<typeof import('@/platform/dnd/index.js').useReorderKeyboard>, id: string, first: boolean, last: boolean }} p
 */
export function MoveButtons({ kit, id, first, last }) {
  return ['up', 'down'].map((d) => {
    const dir = /** @type {'up' | 'down'} */ (d);
    const props = /** @type {{ 'aria-label': string, onClick: () => void }} */ (
      kit.handleProps(id, dir)
    );
    return (
      <IconButton
        key={d}
        icon={dir === 'up' ? 'chevronUp' : 'chevronDown'}
        tooltip={false}
        size="sm"
        isDisabled={dir === 'up' ? first : last}
        label={props['aria-label']}
        onClick={props.onClick}
      />
    );
  });
}
