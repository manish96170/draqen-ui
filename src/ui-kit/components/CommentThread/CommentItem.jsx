import { useFormat, useT } from '@/platform/i18n/react.js';
import { Avatar } from '../Avatar/index.jsx';
import { Chip } from '../Chip/index.jsx';
import { IconButton } from '../IconButton/index.jsx';

/**
 * One comment. `tabIndex` -1 so focus can land here after a neighbour is deleted. An internal comment shows a
 * lock chip with text as well as the tinted surface.
 * @param {{ comment: { id: string, author: { id: string, name: string }, body: string, internal?: boolean,
 *   createdAt: string }, onDelete?: (id: string) => void, renderBody?: (c: any) => import('react').ReactNode }} p
 */
export function CommentItem({ comment: c, onDelete, renderBody }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <li
      className="dq-ct__item"
      data-internal={c.internal ? '' : undefined}
      data-comment-id={c.id}
      tabIndex={-1}
    >
      <Avatar id={c.author.id} name={c.author.name} size={24} decorative />
      <div className="dq-ct__main">
        <div className="dq-ct__meta">
          <strong className="dq-ct__author">{c.author.name}</strong>
          <time dateTime={c.createdAt}>{fmt.dateTime(new Date(c.createdAt))}</time>
          {c.internal && (
            <Chip tone="warning" icon="lock" label={t('common.comment.internal.label')} />
          )}
          {onDelete && (
            <IconButton
              icon="trash"
              size="sm"
              tooltip={false}
              label={t('a11y.comment.delete.aria', { name: c.author.name })}
              onPress={() => onDelete(c.id)}
            />
          )}
        </div>
        <div className="dq-ct__body">{renderBody ? renderBody(c) : c.body}</div>
      </div>
    </li>
  );
}
