import { useEffect, useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { VisuallyHidden } from '../../primitives/VisuallyHidden.jsx';

const SETTLE_MS = 300;

/** The text said once the value has stopped changing for a moment. @param {string} text */
function useSettled(text) {
  const [said, setSaid] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setSaid(text), SETTLE_MS);
    return () => clearTimeout(id);
  }, [text]);
  return said;
}

/**
 * Visible notes under the list (loading, error, empty, "N more") plus one polite live region that announces the
 * result count or "no matches" once per settled result set, never per keystroke.
 * @param {{ id: string, shown: number, more: number, loading: boolean, failed: boolean }} p
 */
export function PickerNotes({ id, shown, more, loading, failed }) {
  const t = useT();
  const empty = !shown && !loading && !failed;
  const tail = more > 0 ? ` ${t('common.picker.more.label', { count: more })}` : '';
  const spoken = loading
    ? ''
    : failed
      ? t('common.picker.error.label')
      : empty
        ? t('common.picker.empty.label')
        : `${t('common.picker.results.message', { count: shown })}${tail}`;
  const said = useSettled(spoken);
  return (
    <>
      <div id={id}>
        {loading && <p className="dq-picker__note">{t('common.list.loading.label')}</p>}
        {failed && <p className="dq-picker__note">{t('common.picker.error.label')}</p>}
        {empty && <p className="dq-picker__note">{t('common.picker.empty.label')}</p>}
        {more > 0 && (
          <p className="dq-picker__note">{t('common.picker.more.label', { count: more })}</p>
        )}
      </div>
      <VisuallyHidden role="status">{said}</VisuallyHidden>
    </>
  );
}
