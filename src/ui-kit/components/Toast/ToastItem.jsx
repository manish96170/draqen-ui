import { useT } from '@/platform/i18n/react.js';
import { Button } from '../Button/index.jsx';
import { Icon } from '../Icon/index.jsx';
import { IconButton } from '../IconButton/index.jsx';

const ICON = {
  neutral: 'info',
  info: 'info',
  success: 'check',
  warning: 'warning',
  error: 'warning',
};

/**
 * One toast. It has no live role of its own: the region's two always-mounted groups announce it once.
 * `onClose(restoreFocus)` removes it; `restoreFocus` is true when the user used a control inside it.
 * @param {{ toast: import('./context.js').ToastInput & { id: number }, onClose: (restoreFocus: boolean) => void }} props
 */
export function ToastItem({ toast, onClose }) {
  const t = useT();
  const kind = toast.kind ?? 'info';
  const run = (/** @type {() => void} */ fn) => () => {
    fn();
    onClose(true);
  };
  return (
    <div className="dq-toast" data-kind={kind}>
      <span className="dq-toast__icon">
        <Icon name={ICON[kind]} />
      </span>
      <div className="dq-toast__text">
        <span className="dq-toast__title">{toast.title}</span>
        {toast.body && <span className="dq-toast__body">{toast.body}</span>}
      </div>
      {toast.undo && (
        <Button size="sm" variant="ghost" onPress={run(toast.undo)}>
          {t('common.toast.undo.label')}
        </Button>
      )}
      {toast.action && (
        <Button size="sm" variant="ghost" onPress={run(toast.action.onPress)}>
          {toast.action.label}
        </Button>
      )}
      <IconButton
        icon="x"
        size="sm"
        tooltip={false}
        label={t('a11y.toast.dismiss.aria')}
        onPress={() => onClose(true)}
      />
    </div>
  );
}
