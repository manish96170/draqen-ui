import { useEffect, useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { classifyError } from './classify.js';
import { ErrorActions } from './ErrorActions.jsx';

/** @param {ReturnType<typeof useT>} t @param {import('./classify.js').ErrorKind} kind */
function bodyFor(t, kind) {
  switch (kind) {
    case 'chunk':
      return t('errors.boundary.chunk_body');
    case 'network':
      return t('errors.boundary.network_body');
    case 'unauthenticated':
      return t('errors.boundary.unauthenticated_body');
    case 'forbidden':
      return t('errors.boundary.forbidden_body');
    case 'not_found':
      return t('errors.boundary.not_found_body');
    case 'rate_limited':
      return t('errors.boundary.rate_limited_body');
    case 'server':
      return t('errors.boundary.server_body');
    default:
      return t('errors.boundary.generic_body');
  }
}

/** @param {ReturnType<typeof useT>} t @param {'app' | 'route' | 'panel'} level */
const titleFor = (t, level) =>
  level === 'app'
    ? t('errors.boundary.app_title')
    : level === 'route'
      ? t('errors.boundary.route_title')
      : t('errors.boundary.panel_title');

/**
 * Fallback card. `role="alert"` announces it; app and route fallbacks also take focus so keyboard users
 * are not left on a removed element.
 * @param {{ error: unknown, reset: () => void, detail: import('./report.js').ErrorDetail }} props
 */
export function ErrorFallback({ error, reset, detail }) {
  const t = useT();
  const level = detail.boundary;
  const info = classifyError(error);
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  useEffect(() => {
    if (level !== 'panel') ref.current?.focus();
  }, [level]);
  return (
    <div
      ref={ref}
      className="dq-error"
      data-dq-error={level}
      data-dq-error-kind={info.kind}
      role="alert"
      tabIndex={-1}
    >
      <h2 className="dq-error__title">{titleFor(t, level)}</h2>
      <p className="dq-error__body">{bodyFor(t, info.kind)}</p>
      {info.requestId ? (
        <p className="dq-error__meta">
          {t('errors.boundary.request_id', { requestId: info.requestId })}
        </p>
      ) : null}
      <ErrorActions info={info} reset={reset} detail={detail} />
    </div>
  );
}
