// Tells the user what happened to a change: one polite "Saved" line (cleared after a few seconds so the next save is
// announced again), or one error toast with Try again. The failed patch comes with the event, so Try again sends the
// same values: an edit is never lost silently.
import { useEffect, useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useToast } from '@/ui-kit';
import { usePrefsClient } from '../prefs-context.js';

const STATUS_MS = 4000;

/** @returns {string} text of the polite live region (empty when nothing was saved lately) */
export function useSaveFeedback() {
  const client = usePrefsClient();
  const toast = useToast();
  const t = useT();
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!status) return undefined;
    const id = setTimeout(() => setStatus(''), STATUS_MS);
    return () => clearTimeout(id);
  }, [status]);
  useEffect(
    () =>
      client.on((e) => {
        if (e.type === 'saved') return setStatus(t('prefs.save.saved.status'));
        const locked = e.code === 'setting_locked';
        const retry = () => void client.set(e.patch ?? {}, { immediate: true });
        setStatus('');
        toast.push({
          kind: 'error',
          title: t('prefs.save.failed.title'),
          body: locked ? t('prefs.save.locked.body') : t('prefs.save.failed.body'),
          action: locked ? undefined : { label: t('prefs.save.retry.label'), onPress: retry },
        });
      }),
    [client, toast, t],
  );
  return status;
}
