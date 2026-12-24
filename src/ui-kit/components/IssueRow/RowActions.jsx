import { useT } from '@/platform/i18n/react.js';
import { IconButton } from '../IconButton/index.jsx';
import { Menu } from '../Menu/index.jsx';

/**
 * "More" button with a Menu of row actions (Move to…, Copy link…): the single-pointer route to everything a
 * gesture (swipe, drag) does. `items` are Menu entries, already translated.
 * @param {{ items?: import('../Menu/MenuItems.jsx').MenuEntry[], issueKey: string }} p
 */
export function RowActions({ items, issueKey }) {
  const t = useT();
  if (!items?.length) return null;
  const name = t('a11y.issue.row.actions.aria', { key: issueKey });
  return (
    <Menu
      label={name}
      items={items}
      trigger={<IconButton icon="more" size="sm" label={name} tooltip={false} />}
    />
  );
}
