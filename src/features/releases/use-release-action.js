import { useRef, useState } from 'react';
import { useT } from '@/platform';
import { useToast } from '@/ui-kit';
import { errorText } from './releases-model.js';

/** Runs `work(idempotencyKey)` with a busy flag and a mapped error. One key per logical attempt: a retry after a
 * failure resends it, a success makes the next one.
 * @param {string} doneKey toast text key @param {() => void} onDone */
export function useReleaseAction(doneKey, onDone) {
  const t = useT();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  /** @param {(key: string) => Promise<unknown>} work @param {Record<string, unknown>} [params] @returns {Promise<boolean>} */
  const submit = async (work, params = {}) => {
    setBusy(true);
    setError('');
    try {
      await work(key.current);
      key.current = crypto.randomUUID();
      // i18n-key: releases.create.done.toast, releases.edit.done.toast, releases.delete.done.toast
      toast.push({ title: t(doneKey, params), kind: 'success' });
      onDone();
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
