import { useRef, useState } from 'react';
import { useT } from '@/platform';
import { useToast } from '@/ui-kit';
import { cyclesApi } from './api.js';
import { errorText, startOfDay } from './cycles-model.js';
import { useMutation } from './use-query.js';

/** Form state and submit of the create dialog. One Idempotency-Key per logical attempt: a retry after a failure resends it.
 * @param {{ teamId: string, onCreated: () => void }} o */
export function useCreateCycle({ teamId, onCreated }) {
  const t = useT();
  const toast = useToast();
  const create = useMutation(cyclesApi.createCycle);
  const [form, setForm] = useState({
    name: '',
    starts: /** @type {string | null} */ (null),
    ends: /** @type {string | null} */ (null),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  const submit = async () => {
    const { name, starts, ends } = form;
    if (!starts || !ends) return setError(t('cycles.create.required.error'));
    if (ends <= starts) return setError(t('cycles.create.dates.error'));
    setBusy(true);
    setError('');
    try {
      const res = await create({
        'Idempotency-Key': key.current,
        cycleCreate: {
          team_id: teamId,
          starts_at: startOfDay(starts),
          ends_at: startOfDay(ends),
          ...(name.trim() && { name: name.trim() }),
        },
      });
      key.current = crypto.randomUUID();
      toast.push({
        title: t('cycles.create.done.toast', { number: res.cycle.number }),
        kind: 'success',
      });
      setForm({ name: '', starts: null, ends: null });
      onCreated();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return {
    form,
    set: (/** @type {Partial<typeof form>} */ p) => setForm({ ...form, ...p }),
    error,
    busy,
    submit,
  };
}
