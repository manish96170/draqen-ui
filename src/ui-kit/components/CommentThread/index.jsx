import { useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { CommentItem } from './CommentItem.jsx';
import css from './CommentThread.css?dq';
import { Composer } from './Composer.jsx';
import { useFocusAfterDelete } from './useFocusAfterDelete.js';

/**
 * Activity thread and composer with an Internal / External (visible to the customer) switch. Store-free: the
 * parent owns `comments` and `onSubmit({ body, internal })` (may be async; a rejection keeps the draft and shows
 * an error). `submitKey` selects Enter or Mod+Enter (the default); Shift+Enter inserts a line break and an IME
 * candidate confirmation never sends. The draft survives re-renders. `canInternal` false hides internal notes (a customer sees external
 * only, no switch); `customerFacing` false means internal only. `onDelete(id)` adds a delete button and keeps
 * focus in the list. Internal comments are never rendered when `canInternal` is false (the server must still not
 * send them). The composer starts internal (the safe choice) unless the app passes `defaultVisibility` (the
 * staff member's last used value, F05 `comments.default_visibility`); `onVisibilityChange` reports each choice so
 * the app can store it. `renderBody(comment)` replaces the plain-text body (for example rich text).
 * @typedef {{ comments: { id: string, author: { id: string, name: string }, body: string, internal?: boolean,
 *   createdAt: string }[], onSubmit: (c: { body: string, internal: boolean }) => unknown, canInternal?: boolean,
 *   customerFacing?: boolean, onDelete?: (id: string) => void, renderBody?: (c: any) => import('react').ReactNode,
 *   defaultVisibility?: 'internal' | 'external', onVisibilityChange?: (v: 'internal' | 'external') => void,
 *   submitKey?: 'enter' | 'mod_enter' }} CommentThreadProps
 * @param {CommentThreadProps} props
 */
export function CommentThread(props) {
  useKitStyles('comment-thread', css);
  const { onDelete, renderBody } = props;
  const canInternal = props.canInternal ?? true;
  const comments = canInternal ? props.comments : props.comments.filter((c) => !c.internal);
  const t = useT();
  const list = useRef(/** @type {HTMLOListElement | null} */ (null));
  const field = useRef(/** @type {HTMLTextAreaElement | null} */ (null));
  const remember = useFocusAfterDelete(
    comments.map((c) => c.id),
    () => list.current,
    () => field.current?.focus(),
  );
  return (
    <section className="dq-ct" aria-label={t('common.comment.activity.label')}>
      <ol className="dq-ct__list" ref={list}>
        {comments.map((c, i) => (
          <CommentItem
            key={c.id}
            comment={c}
            renderBody={renderBody}
            onDelete={onDelete && ((id) => (remember(i), onDelete(id)))}
          />
        ))}
        {!comments.length && <li className="dq-ct__none">{t('common.comment.empty.label')}</li>}
      </ol>
      <Composer
        onSubmit={props.onSubmit}
        canInternal={canInternal}
        customerFacing={props.customerFacing ?? true}
        defaultVisibility={props.defaultVisibility}
        onVisibilityChange={props.onVisibilityChange}
        fieldRef={field}
        submitKey={props.submitKey}
      />
    </section>
  );
}
