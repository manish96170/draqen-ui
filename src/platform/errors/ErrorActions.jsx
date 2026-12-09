import { useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { diagnosticsText } from './report.js';

/** @param {string} text @returns {Promise<boolean>} */
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Buttons of a fallback. Try again only when retrying can help; Reload on app and route levels; Copy
 * details on the app level. The copy result is announced through a status region.
 * @param {{ info: import('./classify.js').ErrorInfo, reset: () => void, detail: import('./report.js').ErrorDetail }} props
 */
export function ErrorActions({ info, reset, detail }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const level = detail.boundary;
  return (
    <>
      <div className="dq-error__actions">
        {info.retryable ? (
          <button type="button" className="dq-btn" onClick={reset}>
            {t('errors.boundary.retry')}
          </button>
        ) : null}
        {level !== 'panel' ? (
          <button type="button" className="dq-btn dq-btn--quiet" onClick={() => location.reload()}>
            {t('errors.boundary.reload')}
          </button>
        ) : null}
        {level === 'app' ? (
          <button
            type="button"
            className="dq-btn dq-btn--quiet"
            onClick={async () => setCopied(await copy(diagnosticsText(detail)))}
          >
            {t('errors.boundary.copy')}
          </button>
        ) : null}
      </div>
      <p className="dq-error__status" role="status">
        {copied ? t('errors.boundary.copied') : ''}
      </p>
    </>
  );
}
