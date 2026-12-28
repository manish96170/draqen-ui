import { useRef, useState } from 'react';
import { useT } from '@/platform';
import { useToast } from '@/ui-kit';
import { errorText } from './workflows-model.js';

/** Runs `work(idempotencyKey)` with a busy flag and a mapped error. One key per logical attempt: a retry after a
 * failure resends it, a success makes the next one.
 * @param {string} doneKey toast text key @param {() => unknown} onDone */
export function useWorkflowAction(doneKey, onDone) {
  const t = useT();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  const last = useRef('');
  /** @param {(key: string) => Promise<any>} work @param {Record<string, unknown>} [params] @param {string} [body] identifies the request body: a changed body gets a new key @returns {Promise<boolean>} */
  const submit = async (work, params = {}, body = '') => {
    if (body !== last.current) key.current = crypto.randomUUID();
    last.current = body;
    setBusy(true);
    setError('');
    try {
      await work(key.current);
      key.current = crypto.randomUUID();
      // i18n-key: admin_workflows.draft.saved.toast, admin_workflows.visibility.saved.toast, admin_workflows.discard.done.toast, admin_workflows.publish.done.toast, admin_workflows.archive.done.toast, admin_workflows.restore.done.toast
      toast.push({ title: t(doneKey, params), kind: 'success' });
      await onDone();
      return true;
    } catch (e) {
      setError(errorText(t, e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { submit, error, busy };
}
