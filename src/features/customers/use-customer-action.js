import { useRef, useState } from 'react';
import { useT } from '@/platform';
import { useToast } from '@/ui-kit';
import { errorText } from './customers-model.js';

/** Runs `work(idempotencyKey)` with a busy flag and a mapped error. One key per logical attempt: a retry after a
 * failure resends it only while the body is unchanged (a changed body gets a new key), a success makes the next one.
 * @param {string} doneKey toast text key @param {() => void} onDone @param {(e: any) => void} [onFail] */
export function useCustomerAction(doneKey, onDone, onFail) {
  const t = useT();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  const sent = useRef(/** @type {string | null} */ (null));
  /**
   * @param {(key: string) => Promise<unknown>} work
   * @param {Record<string, unknown>} [params]
   * @param {unknown} [body] what the attempt sends
   * @returns {Promise<boolean>}
   */
  const submit = async (work, params = {}, body = null) => {
    const serial = JSON.stringify(body);
    if (sent.current !== null && sent.current !== serial) key.current = crypto.randomUUID();
    sent.current = serial;
    setBusy(true);
    setError('');
    try {
      await work(key.current);
      key.current = crypto.randomUUID();
      sent.current = null;
      // i18n-key: customers.create.done.toast, customers.edit.done.toast, customers.archive.done.toast
      toast.push({ title: t(doneKey, params), kind: 'success' });
      onDone();
      return true;
    } catch (e) {
      setError(errorText(t, e));
      onFail?.(e);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { submit, error, busy };
}
