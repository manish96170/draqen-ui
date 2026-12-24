import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './StatusScreen.css?dq';

const KINDS = {
  forbidden: { code: '403', icon: 'lock', tone: 'neutral' },
  not_found: { code: '404', icon: 'search', tone: 'neutral' },
  banned: { code: undefined, icon: 'lock', tone: 'danger' },
  maintenance: { code: undefined, icon: 'clock', tone: 'warning' },
};

/** @param {ReturnType<typeof useT>} t */
const COPY = (t) => ({
  forbidden: { title: t('common.status.forbidden.title'), body: t('common.status.forbidden.body') },
  not_found: { title: t('common.status.not_found.title'), body: t('common.status.not_found.body') },
  banned: { title: t('common.status.banned.title'), body: t('common.status.banned.body') },
  maintenance: {
    title: t('common.status.maintenance.title'),
    body: t('common.status.maintenance.body'),
  },
});

/**
 * Full-page system state (no permission, not found, suspended account, maintenance). Store-free: it needs only
 * the i18n runtime. `kind` supplies the translated title, text, icon and code; every one can be overridden with
 * already-translated props. It is an `h1` and has no live role (it is the page, not an update); the page that
 * renders it owns the `main` landmark and moves focus to the heading after navigation. `actions` is a node
 * (Buttons or links), `meta` a small line such as a request id.
 * @typedef {{ kind?: keyof typeof KINDS, code?: string, icon?: string, tone?: 'neutral' | 'danger' | 'warning',
 *   title?: string, description?: string, actions?: import('react').ReactNode, meta?: string,
 *   className?: string }} StatusScreenProps
 * @param {StatusScreenProps} props
 */
export function StatusScreen({
  kind,
  code,
  icon,
  tone,
  title,
  description,
  actions,
  meta,
  className,
}) {
  useKitStyles('statusscreen', css);
  const t = useT();
  const k = kind ? KINDS[kind] : undefined;
  const text = kind ? COPY(t)[kind] : undefined;
  const shownCode = code ?? k?.code;
  const shownTone = tone ?? k?.tone ?? 'neutral';
  return (
    <section className={cx('dq-sscreen', className)} data-tone={shownTone}>
      <span className="dq-sscreen__icon">
        <Icon name={icon ?? k?.icon ?? 'warning'} size={28} />
      </span>
      {shownCode && <span className="dq-sscreen__code">{shownCode}</span>}
      <h1 className="dq-sscreen__title" tabIndex={-1}>
        {title ?? text?.title ?? ''}
      </h1>
      {(description ?? text) && <p className="dq-sscreen__desc">{description ?? text?.body}</p>}
      {actions && <div className="dq-sscreen__actions">{actions}</div>}
      {meta && <p className="dq-sscreen__meta">{meta}</p>}
    </section>
  );
}
