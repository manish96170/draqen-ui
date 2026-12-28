import { useState } from 'react';
import { useT } from '@/platform';
import { versionsApi } from './api.js';
import { createBody, patchBody } from './releases-model.js';
import { useReleaseAction } from './use-release-action.js';
import { useMutation } from './use-query.js';

/** @param {string | null | undefined} s */
const dayOf = (s) => (s ? s.slice(0, 10) : null);

/** Form state and submit of the create and edit dialog: `createVersion`, or `updateVersion` with `expected_version`.
 * @param {{ release: import('./releases-model.js').Version | null, onSaved: () => void }} o */
export function useReleaseForm({ release, onSaved }) {
  const t = useT();
  const create = useMutation(versionsApi.createVersion);
  const update = useMutation(versionsApi.updateVersion);
  const [form, setForm] = useState({
    name: release?.name ?? '',
    description: release?.description ?? '',
    start: dayOf(release?.start_date),
    end: dayOf(release?.release_date),
    state: release?.state ?? 'planned',
    team: '',
  });
  const [invalid, setInvalid] = useState('');
  const act = useReleaseAction(
    release ? 'releases.edit.done.toast' : 'releases.create.done.toast',
    onSaved,
  );
  const set = (/** @type {Partial<typeof form>} */ p) => setForm({ ...form, ...p });
  const body = release ? patchBody(release, form) : createBody(form);
  const save = (/** @type {string} */ k) =>
    release
      ? update({
          id: release.id,
          'Idempotency-Key': k,
          planningVersionPatch: /** @type {any} */ (body),
        })
      : create({ 'Idempotency-Key': k, planningVersionCreate: /** @type {any} */ (body) });
  const submit = async () => {
    const name = form.name.trim();
    if (!name) return setInvalid(t('releases.form.name.error'));
    if (form.start && form.end && form.end < form.start)
      return setInvalid(t('releases.form.dates.error'));
    setInvalid('');
    await act.submit(save, { name }, body);
  };
  return { form, set, busy: act.busy, error: invalid || act.error, submit };
}
